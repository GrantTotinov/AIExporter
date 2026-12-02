// @vitest-environment jsdom
import { readFileSync, writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { buildPdfBlob } from "../src/pdf-export";
import { buildDocxBlob } from "../src/docx-export";
import { buildHtmlDocument } from "../src/html-export";
import { buildXlsxBlob } from "../src/xlsx-export";
import { buildNotionPage } from "../src/notion-blocks";
import {
  buildContentForFormat,
  buildMarkdownFromMessages,
  type Message,
} from "../src/export-builders";
import { DEFAULT_SETTINGS, type Settings } from "../src/settings";

/*
 * ---------------------------------------------------------
 * ONE NASTY CHAT, EVERY FORMAT
 * ---------------------------------------------------------
 *
 * A chat holding everything that has broken an export, or could:
 * deep and broken-up lists, code inside them, unclosed fences and
 * formulas, ragged tables, script injection, every script the PDF
 * has fonts for, control characters, CRLF, a 5,000-letter word.
 * Each part carries a marker (ZQ01...), and every marker has to
 * come out in every format, in a file that format's readers open.
 * Set TORTURE_OUT=<folder> to keep the files for a look.
 */

const MARKERS = Array.from({ length: 34 }, (_, index) => `ZQ${String(index + 1).padStart(2, "0")}`);

const ANSWER = [
  '# Heading ZQ01 with <angle> & "quotes"',
  "###### Tiny heading ZQ02",
  "Paragraph with **bold**, *italic*, ***both***, ~~strike~~, `inline <code>` ZQ03, 5 * 3 * 2 = 30, \\*escaped\\*, snake_case_name.",
  `Long word: ${"a".repeat(5000)} ZQ04`,
  "Links: [label ZQ05](https://example.com/a_(b)?q=1&x=y) [bad](javascript:alert(1)) <https://auto.link/ZQ06> https://bare.url/path_ZQ07",
  "",
  "> Quote ZQ08",
  ">> nested quote",
  "",
  "<script>alert('ZQ09')</script> <img src=x onerror=alert(1)>",
  "",
  "Math: $x^2$ and \\(\\alpha\\) and $$\\int_0^1 x\\,dx$$ and prices $5 and $10 ZQ10",
  "",
  "Unclosed math $$ start ZQ11",
  "",
  "- a ZQ12",
  "  - b",
  "    - c",
  "      - d",
  "        - e",
  "          - f deep ZQ13",
  "",
  "0. zero start ZQ14",
  "1. one",
  "",
  "123456789. big start ZQ15",
  "",
  "1730000000000. not a list ZQ16",
  "",
  "1. Step with code ZQ17",
  "   ```zig",
  "   const x = 1;",
  "   ```",
  "2. Next step",
  "",
  "| H1 ZQ18 | H2 | H3 |",
  "|---|---|---|",
  "| a \\| pipe | `code` | **b** |",
  "| ragged |",
  // A cell past the header's is dropped, as GitHub's Markdown does
  "| x | y | z ZQ19 | extra |",
  "",
  `| ${Array.from({ length: 30 }, (_, i) => `c${i}`).join(" | ")} |`,
  `| ${Array.from({ length: 30 }, () => "---").join(" | ")} |`,
  `| ${Array.from({ length: 30 }, (_, i) => `v${i}`).join(" | ")} |`,
  "",
  "~~~python",
  "s = '```' # ZQ20",
  "~~~",
  "",
  "````md",
  "```js",
  "inner ZQ21",
  "```",
  "````",
  "",
  "```<script>alert(1)</script>",
  "label injection ZQ22",
  "```",
  "",
  "```",
  "```",
  "",
  "---",
  "",
  "<small>small print ZQ23</small>",
  "",
  "Emoji 😀👨‍👩‍👧‍👦🇧🇬 ZQ24",
  "",
  "مرحبا بالعالم ZQ25",
  "",
  "שלום עולם, 你好世界 日本語 한국어 ZQ26",
  "",
  "नमस्ते दुनिया สวัสดีชาวโลก ZQ27",
  "",
  "Control chars: a\u0007b\u001bc￾\uD800 ZQ28",
  "",
  "Tabs:\tcol1\tcol2 ZQ29",
  "",
  "CRLF line\r\nnext ZQ30",
  "",
  "```unclosed",
  "code till the end ZQ31",
].join("\n");

const MESSAGES: Message[] = [
  {
    id: "u1",
    role: "user",
    order: 0,
    content: "**Pasted text**\n\n````\n```\nnested fence\n```\n````\n\nWhy? <b>",
    imagePaths: ["images/missing.png"],
    time: Date.UTC(2026, 10, 9, 12, 0),
  },
  {
    id: "a1",
    role: "assistant",
    order: 1,
    content: ANSWER,
    thinking: "Thinking ZQ32 with **bold** and `code`",
    sources: [
      { title: "Src <b> ZQ33", url: "https://src.example/a?x=1&y=2" },
      { title: "", url: "" },
      { title: "js", url: "javascript:alert(1)" },
    ],
    time: Date.UTC(2026, 10, 9, 12, 1),
    model: "gpt-<x> & ZQ34",
  },
  { id: "u2", role: "user", order: 2, content: "   " },
];

const SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  includeThinking: true,
  includeSources: true,
  includeMessageDetails: true,
};
const TITLE = 'Weird: "chat" / <title> 😀 - ChatGPT';
const URL_ = "https://chatgpt.com/c/6ac98449-b5bc-83eb-ae8a-4d106de5aaa0";
const OUT = process.env.TORTURE_OUT;

const missing = (text: string) => MARKERS.filter((marker) => !text.includes(marker));

/* Uncompressed entries (see zip.ts), by name */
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

function expectWellFormedXml(name: string, xml: string): Document {
  const parsed = new DOMParser().parseFromString(xml, "application/xml");

  expect(parsed.querySelector("parsererror"), name).toBeNull();
  return parsed;
}

async function keep(name: string, data: Blob | string): Promise<void> {
  if (OUT) {
    writeFileSync(
      `${OUT}/${name}`,
      typeof data === "string" ? data : new Uint8Array(await data.arrayBuffer()),
    );
  }
}

describe("a chat full of edge cases, in every format", () => {
  beforeAll(() => {
    vi.stubGlobal("chrome", {
      runtime: { getURL: (path: string) => `ext:///${path}` },
      storage: { sync: { get: async (defaults: object) => ({ ...defaults, ...SETTINGS }) } },
    });
    vi.stubGlobal("fetch", async (url: string) =>
      new Response(readFileSync(`public/${String(url).replace("ext:///", "")}`)),
    );
  });

  it("PDF: a whole file", { timeout: 60_000 }, async () => {
    const blob = await buildPdfBlob(MESSAGES, [], SETTINGS, TITLE, URL_);
    const text = new TextDecoder("latin1").decode(new Uint8Array(await blob.arrayBuffer()));

    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    await keep("torture.pdf", blob);
  });

  it("Word: every part well-formed, every marker in it", { timeout: 60_000 }, async () => {
    const blob = await buildDocxBlob(MESSAGES, [], SETTINGS, { tabTitle: TITLE, tabUrl: URL_ });
    const files = await unzip(blob);

    for (const [name, xml] of files) {
      if (/\.(xml|rels)$/.test(name)) {
        expectWellFormedXml(name, xml);
      }
    }

    const document = expectWellFormedXml("document.xml", files.get("word/document.xml") ?? "");
    const text = [...document.getElementsByTagName("w:t")].map((node) => node.textContent).join("");

    expect(missing(text)).toEqual([]);
    await keep("torture.docx", blob);
  });

  it("HTML: no script, no handler, no javascript: link; every marker shown", { timeout: 60_000 }, async () => {
    const html = await buildHtmlDocument(MESSAGES, [], SETTINGS, { tabTitle: TITLE, tabUrl: URL_ });
    const page = new DOMParser().parseFromString(html, "text/html");
    const attributes = [...page.querySelectorAll("*")].flatMap((element) => [
      ...element.attributes,
    ]);

    expect(page.querySelector("script, iframe, object, embed")).toBeNull();
    expect(attributes.filter((attribute) => /^on/i.test(attribute.name))).toEqual([]);
    expect(
      attributes.filter((attribute) => /^\s*javascript:/i.test(attribute.value)),
    ).toEqual([]);
    expect(missing(page.body.textContent ?? "")).toEqual([]);
    await keep("torture.html", html);
  });

  it("Excel: every part well-formed, every marker in it", async () => {
    const files = await unzip(buildXlsxBlob(MESSAGES, SETTINGS, URL_));
    let text = "";

    for (const [name, xml] of files) {
      if (/\.(xml|rels)$/.test(name)) {
        text += expectWellFormedXml(name, xml).documentElement.textContent;
      }
    }

    expect(missing(text)).toEqual([]);
  });

  it("Markdown, text, JSON and CSV: every marker, JSON and CSV that parse", async () => {
    const markdown = await buildMarkdownFromMessages(MESSAGES, {
      tabTitle: TITLE,
      tabUrl: URL_,
      properties: true,
    });
    const txt = buildContentForFormat("txt", markdown, MESSAGES, SETTINGS).content;
    const json = buildContentForFormat("json", markdown, MESSAGES, SETTINGS).content;
    const csv = buildContentForFormat("csv", markdown, MESSAGES, SETTINGS).content;

    expect(missing(markdown)).toEqual([]);
    expect(missing(txt)).toEqual([]);
    expect(missing(json)).toEqual([]);
    expect(missing(csv)).toEqual([]);
    expect(() => JSON.parse(json)).not.toThrow();

    // RFC 4180: every row has as many fields as the header
    const rows: string[][] = [[]];
    let field = "";
    let quoted = false;

    for (let i = 0; i < csv.length; i++) {
      const char = csv[i];

      if (quoted) {
        if (char === '"' && csv[i + 1] === '"') {
          field += '"';
          i++;
        } else if (char === '"') {
          quoted = false;
        } else {
          field += char;
        }
      } else if (char === '"') {
        quoted = true;
      } else if (char === ",") {
        rows[rows.length - 1].push(field);
        field = "";
      } else if (char === "\n" || (char === "\r" && csv[i + 1] === "\n")) {
        if (char === "\r") i++;
        rows[rows.length - 1].push(field);
        field = "";
        rows.push([]);
      } else {
        field += char;
      }
    }

    rows[rows.length - 1].push(field);
    const complete = rows.filter((row) => row.some((cell) => cell !== ""));

    expect(quoted).toBe(false);
    expect(new Set(complete.map((row) => row.length)).size).toBe(1);
    await keep("torture.md", markdown);
    await keep("torture.txt", txt);
  });

  /*
   * Random mixes of the same pieces, and of broken ones - an
   * unclosed bold or link, a stray formula or note marker (the
   * private-use characters AI Exporter itself puts in, see math.ts
   * and source-notes.ts), a note citing a source the reply hasn't.
   * TORTURE_ROUNDS=200 for a longer hunt.
   */
  it("builds every format from random Markdown, valid each time", { timeout: 600_000 }, async () => {
    let seed = Number(process.env.FUZZ_SEED ?? 31337);
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const pieces = [
      ...ANSWER.split("\n").filter((line) => !line.startsWith("Long word")),
      "**unclosed bold", "*unclosed italic", "[unclosed link](", "![img](", "](", "[](javascript:x)",
      "| a |", "|---|", "| b |", "> ", ">", "```", "~~~", "````", "$$", "$", "\\(", "\\[", "\\]",
      "<small>", "</small>", "<b>", "&amp;", "&#x0;", "&lt;script&gt;",
      "", "", "0", "", "", "9", "1,2,999",
      "urlxhttps://a.b", "", "",
      "   - indented", "\t- tab bullet", "1.", "1. ", "-", "- ", "* * *", "___", "#", "# ", "#######",
      "", "", "", "\r", " ", "‏", "﻿",
    ];
    const rounds = Number(process.env.TORTURE_ROUNDS ?? 12);

    for (let round = 0; round < rounds; round++) {
      const content = Array.from(
        { length: 1 + Math.floor(random() * 30) },
        () => pieces[Math.floor(random() * pieces.length)],
      ).join(random() < 0.5 ? "\n" : random() < 0.5 ? "\n\n" : " ");
      const messages: Message[] = [
        { id: "u", role: "user", order: 0, content: content.split("").reverse().join("") },
        { id: "a", role: "assistant", order: 1, content, thinking: content.slice(0, 200), sources: MESSAGES[1].sources },
      ];
      const label = `round ${round}: ${JSON.stringify(content).slice(0, 400)}`;

      const docx = await unzip(await buildDocxBlob(messages, [], SETTINGS, { tabTitle: TITLE, tabUrl: URL_ }));

      for (const [name, xml] of docx) {
        if (/\.(xml|rels)$/.test(name)) {
          expect(
            new DOMParser().parseFromString(xml, "application/xml").querySelector("parsererror"),
            `${label} ${name}`,
          ).toBeNull();
        }
      }

      for (const [name, xml] of await unzip(buildXlsxBlob(messages, SETTINGS, URL_))) {
        expect(
          new DOMParser().parseFromString(xml, "application/xml").querySelector("parsererror"),
          `${label} ${name}`,
        ).toBeNull();
      }

      const page = new DOMParser().parseFromString(
        await buildHtmlDocument(messages, [], SETTINGS, { tabTitle: TITLE, tabUrl: URL_ }),
        "text/html",
      );

      expect(page.querySelector("script, iframe, object, embed"), label).toBeNull();
      expect(
        [...page.querySelectorAll("*")].flatMap((element) =>
          [...element.attributes].filter(
            (attribute) => /^on/i.test(attribute.name) || /^\s*javascript:/i.test(attribute.value),
          ),
        ),
        label,
      ).toEqual([]);

      const markdown = await buildMarkdownFromMessages(messages, { tabTitle: TITLE, tabUrl: URL_, properties: true });

      for (const format of ["txt", "json", "csv"] as const) {
        expect(() => buildContentForFormat(format, markdown, messages, SETTINGS), label).not.toThrow();
      }

      expect(() => buildNotionPage(messages, SETTINGS, { tabTitle: TITLE, tabUrl: URL_ }), label).not.toThrow();

      if (round % 4 === 0) {
        const pdf = new Uint8Array(await (await buildPdfBlob(messages, [], SETTINGS, TITLE, URL_)).arrayBuffer());

        expect(new TextDecoder("latin1").decode(pdf.subarray(0, 5)), label).toBe("%PDF-");
      }
    }
  });

  it("Notion: within Notion's limits, every marker in it", () => {
    const page = buildNotionPage(MESSAGES, SETTINGS, { tabTitle: TITLE, tabUrl: URL_ });
    const problems: string[] = [];
    let text = "";

    const walk = (value: unknown, path: string): void => {
      if (Array.isArray(value)) {
        if (path.endsWith(".children") && value.length > 100) {
          problems.push(`${path} has ${value.length} children`);
        }
        value.forEach((item, index) => walk(item, `${path}[${index}]`));
      } else if (value && typeof value === "object") {
        const record = value as Record<string, unknown>;

        if (path.endsWith(".rich_text") || Array.isArray(record.rich_text)) {
          // checked below, per text object
        }

        if (typeof record.content === "string") {
          text += record.content;

          if (record.content.length > 2000) {
            problems.push(`${path} has ${record.content.length} characters`);
          }
        }

        if (typeof record.url === "string" && /^\s*javascript:/i.test(record.url)) {
          problems.push(`${path} links to ${record.url}`);
        }

        for (const [key, child] of Object.entries(record)) {
          walk(child, `${path}.${key}`);
        }
      }
    };

    walk(page, "page");
    expect(problems).toEqual([]);
    expect(missing(text)).toEqual([]);
  });
});
