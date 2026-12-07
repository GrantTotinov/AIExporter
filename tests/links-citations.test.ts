// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createExportZipBlob, type Message } from "../src/export-builders";
import { buildDocxBlob } from "../src/docx-export";
import { buildPdfBlob } from "../src/pdf-export";
import { SAFE_LINK_RE, parseInline } from "../src/markdown-parse";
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

/* A Gemini reply that wrote its own citations, as in JT's screenshot */
const WRITTEN = [
  "Le bailleur doit agir [5][6][7] — mais il impose [1].",
  "",
  "Citations :",
  "",
  "[1] Article L521-1 du Code de la construction https://www.doctrine.fr/l/texts/codes/LEGITEXT000006074096",
  "",
  "[5] Article 1719 du Code civil https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006443069",
  "",
  "[6] L'obligation de délivrance https://kohenavocats.fr/2026/04/05/article-1719",
  "",
  "[7] Le relogement https://www.nous-avocats.fr/actualites/id-328",
].join("\n");

const WRITTEN_CHAT: Message[] = [
  { id: "1", role: "user", order: 0, content: "Mon logement est insalubre." },
  { id: "2", role: "assistant", order: 1, content: WRITTEN },
  { id: "3", role: "user", order: 2, content: "Et ensuite ?" },
  { id: "4", role: "assistant", order: 3, content: "Voir [1].\n\n[1] Service-public https://www.service-public.fr/x" },
];

describe("Word: citation numbers", () => {
  it("links a reply's written [n] to its own [n] line, per reply", async () => {
    const files = await unzip(await buildDocxBlob(WRITTEN_CHAT, [], DEFAULT_SETTINGS, SOURCE));
    const document = files.get("word/document.xml") ?? "";
    const parsed = new DOMParser().parseFromString(document, "application/xml");
    const names = [...document.matchAll(/<w:bookmarkStart w:id="\d+" w:name="([^"]+)"\/>/g)].map((match) => match[1]);
    const anchors = [...document.matchAll(/<w:hyperlink w:anchor="([^"]+)"/g)].map((match) => match[1]);

    expect(parsed.querySelector("parsererror")).toBeNull();
    expect(names).toEqual(["cite_1_t1", "cite_1_t5", "cite_1_t6", "cite_1_t7", "cite_3_t1"]);
    expect(anchors).toEqual(["cite_1_t5", "cite_1_t6", "cite_1_t7", "cite_1_t1", "cite_3_t1"]);
    // Every web address in the list is a link of its own
    expect(files.get("word/_rels/document.xml.rels")).toContain(
      'Target="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006443069" TargetMode="External"',
    );
  });

  it("links a note to its source's entry, which links to the page", async () => {
    const files = await unzip(
      await buildDocxBlob(
        [
          { id: "1", role: "user", order: 0, content: "Rome?" },
          {
            id: "2",
            role: "assistant",
            order: 1,
            content: `In 753 BC${String.fromCharCode(0xe310)}1${String.fromCharCode(0xe311)}.`,
            sources: [{ title: "History of Rome", url: "https://history.example/rome" }],
          },
        ],
        [],
        DEFAULT_SETTINGS,
        SOURCE,
      ),
    );
    const document = files.get("word/document.xml") ?? "";

    expect(document).toContain('<w:hyperlink w:anchor="cite_1_1" w:history="1">');
    expect(document).toMatch(/<w:bookmarkStart w:id="\d+" w:name="cite_1_1"\/><w:hyperlink r:id=/);
    expect(files.get("word/_rels/document.xml.rels")).toContain('Target="https://history.example/rome"');
  });
});

describe("PDF: citation numbers", () => {
  it("makes every written [n] with a line of its own a jump to that line", async () => {
    const pdf = await pdfText(WRITTEN_CHAT);
    const jumps = [...pdf.matchAll(/\/Subtype \/Link [^>]*\/Dest \[\d+ 0 R \/XYZ/g)];
    const links = [...pdf.matchAll(/\/URI \(([^)]*)\)/g)].map((match) => match[1]);

    // [5] [6] [7] [1] in the first reply, [1] in the second
    expect(jumps).toHaveLength(5);
    expect(links).toContain("https://www.nous-avocats.fr/actualites/id-328");
  });
});

describe("links to uploaded files saved beside the document", () => {
  it("allows a plain attachments/ path, nothing that climbs out or runs script", () => {
    expect(SAFE_LINK_RE.test("attachments/notes.txt")).toBe(true);
    expect(SAFE_LINK_RE.test("attachments/../../secret")).toBe(false);
    expect(SAFE_LINK_RE.test("attachments/x:y")).toBe(false);
    expect(SAFE_LINK_RE.test("javascript:alert(1)")).toBe(false);
    expect(SAFE_LINK_RE.test("images/a.png")).toBe(false);
  });

  it("links the file from Word, relative to the document", async () => {
    const messages: Message[] = [
      {
        id: "1",
        role: "user",
        order: 0,
        content: "[Attachment: notes.txt](attachments/notes.txt)\n\nSum it up.",
        attachmentPaths: ["attachments/notes.txt"],
      },
    ];
    const files = await unzip(await buildDocxBlob(messages, [], DEFAULT_SETTINGS, SOURCE));

    expect(files.get("word/_rels/document.xml.rels")).toContain(
      'Target="attachments/notes.txt" TargetMode="External"',
    );
  });

  it("links the file from a PDF too", async () => {
    const pdf = await pdfText([
      {
        id: "1",
        role: "user",
        order: 0,
        content: "[Attachment: notes.txt](attachments/notes.txt)",
        attachmentPaths: ["attachments/notes.txt"],
      },
    ]);

    expect(pdf).toContain("/URI (attachments/notes.txt)");
  });

  it("zips the document with its attachments/ folder", async () => {
    const document = new Uint8Array([37, 80, 68, 70]);
    const files = await unzip(
      createExportZipBlob(document, "chat.pdf", [
        { path: "attachments/notes.txt", mimeType: "text/plain", base64: btoa("hi"), sizeBytes: 2 },
      ]),
    );

    expect([...files.keys()]).toEqual([
      "chat/",
      "chat/chat.pdf",
      "chat/images/",
      "chat/attachments/",
      "chat/attachments/notes.txt",
    ]);
    expect(files.get("chat/chat.pdf")).toBe("%PDF");
    expect(files.get("chat/attachments/notes.txt")).toBe("hi");
  });
});
