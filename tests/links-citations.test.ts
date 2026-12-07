// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "../src/export-builders";
import { buildDocxBlob } from "../src/docx-export";
import { buildPdfBlob } from "../src/pdf-export";
import { parseInline } from "../src/markdown-parse";
import { DEFAULT_SETTINGS } from "../src/settings";

const SOURCE = { tabTitle: "Links - Gemini", tabUrl: "https://gemini.google.com/app/1" };

async function unzip(blob: Blob): Promise<Map<string, string>> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const files = new Map<string, string>();
  const decoder = new TextDecoder();
  let offset = 0;

  while (view.getUint32(offset, true) === 0x04034b50) {
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;

    files.set(
      decoder.decode(bytes.subarray(nameStart, nameStart + nameLength)),
      decoder.decode(bytes.subarray(dataStart, dataStart + size)),
    );
    offset = dataStart + size;
  }

  return files;
}

async function pdfText(messages: Message[]): Promise<string> {
  const blob = await buildPdfBlob(messages, [], DEFAULT_SETTINGS, SOURCE.tabTitle, SOURCE.tabUrl);

  return new TextDecoder("latin1").decode(new Uint8Array(await blob.arrayBuffer()));
}

beforeEach(() => {
  vi.stubGlobal("chrome", {
    runtime: { getURL: (path: string) => `ext:///${path}` },
  });
  vi.stubGlobal("fetch", async (url: string) => {
    return new Response(readFileSync(`public/${url.replace("ext:///", "")}`));
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseInline: bare addresses", () => {
  it("links a bare web address, without the punctuation after it", () => {
    expect(parseInline("See https://a.example/x?y=1. Then")).toEqual([
      { text: "See " },
      { text: "https://a.example/x?y=1", link: "https://a.example/x?y=1" },
      { text: ". Then" },
    ]);
  });

  it("keeps a parenthesis the address opened, drops one it didn't", () => {
    expect(parseInline("(https://e.org/A_(b))")).toEqual([
      { text: "(" },
      { text: "https://e.org/A_(b)", link: "https://e.org/A_(b)" },
      { text: ")" },
    ]);
  });

  it("links an email address to mailto:", () => {
    expect(parseInline("Write to jt.user+x@mail.example.fr, please")).toEqual([
      { text: "Write to " },
      { text: "jt.user+x@mail.example.fr", link: "mailto:jt.user+x@mail.example.fr" },
      { text: ", please" },
    ]);
  });

  it("leaves addresses in inline code and in a link's label alone", () => {
    expect(parseInline("`curl https://a.example`")).toEqual([
      { text: "curl https://a.example", code: true },
    ]);
    expect(parseInline("[https://shown.example](https://real.example)")).toEqual([
      { text: "https://shown.example", link: "https://real.example" },
    ]);
  });

  it("marks [4] as a possible citation, but not arr[4] or [4](url)", () => {
    expect(parseInline("logement [5][6] arr[1] [2](https://x.example)")).toEqual([
      { text: "logement " },
      { text: "[5]", cite: 5 },
      { text: "[6]", cite: 6 },
      { text: " arr[1] " },
      { text: "2", link: "https://x.example" },
    ]);
  });

  it("doesn't take long runs of letters for an email address", () => {
    const text = `${"a".repeat(50_000)}@`;
    const started = Date.now();

    expect(parseInline(text)).toEqual([{ text }]);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

describe("Word: links in prompts and replies", () => {
  it("makes bare web and email addresses hyperlinks, but not in code blocks", async () => {
    const files = await unzip(
      await buildDocxBlob(
        [
          { id: "1", role: "user", order: 0, content: "Mail me at jt@example.fr or see https://user.example/q" },
          {
            id: "2",
            role: "assistant",
            order: 1,
            content: "Read https://reply.example/a.\n\n```\ncurl https://code.example\n```",
          },
        ],
        [],
        DEFAULT_SETTINGS,
        SOURCE,
      ),
    );
    const document = files.get("word/document.xml") ?? "";
    const rels = files.get("word/_rels/document.xml.rels") ?? "";

    expect(rels).toContain('Target="mailto:jt@example.fr" TargetMode="External"');
    expect(rels).toContain('Target="https://user.example/q" TargetMode="External"');
    expect(rels).toContain('Target="https://reply.example/a" TargetMode="External"');
    expect(rels).not.toContain("code.example");
    expect(document).toContain('<w:rStyle w:val="Hyperlink"/>');
  });
});

describe("PDF: links in prompts and replies", () => {
  it("makes bare web and email addresses links, and never a javascript: one", async () => {
    const pdf = await pdfText([
      { id: "1", role: "user", order: 0, content: "Mail jt@example.fr, see https://user.example/q" },
      { id: "2", role: "assistant", order: 1, content: "A [trap](javascript:alert(1)) and https://reply.example/a" },
    ]);
    const links = [...pdf.matchAll(/\/URI \(([^)]*)\)/g)].map((match) => match[1]);

    expect(links).toEqual(
      expect.arrayContaining(["mailto:jt@example.fr", "https://user.example/q", "https://reply.example/a"]),
    );
    expect(links.some((link) => link.startsWith("javascript"))).toBe(false);
  });
});
