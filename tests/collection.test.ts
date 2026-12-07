// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { collectionDocument, type CollectionItem } from "../src/collection";
import { buildMarkdownFromMessages } from "../src/export-builders";
import { buildDocxBlob } from "../src/docx-export";
import { buildPdfBlob } from "../src/pdf-export";
import { DEFAULT_SETTINGS } from "../src/settings";

const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAC56t6BAAAAEklEQVR4nGP4z8DwHwyBDAYGAEbqBf2Q2yHTAAAAAElFTkSuQmCC";

const ITEMS: CollectionItem[] = [
  {
    id: "a",
    position: 1,
    title: "Rome - ChatGPT",
    url: "https://chatgpt.com/c/1",
    addedAt: Date.UTC(2026, 11, 6),
    messages: [
      {
        id: "1",
        role: "user",
        order: 0,
        content: "When was Rome founded? ![Image 1](images/image-001.png)",
        imagePaths: ["images/image-001.png"],
      },
      { id: "2", role: "assistant", order: 1, content: "In 753 BC." },
    ],
    images: [
      {
        path: "images/image-001.png",
        mimeType: "image/png",
        base64: PNG,
        sizeBytes: 70,
      },
    ],
  },
  {
    id: "b",
    position: 2,
    title: "Rome",
    url: "https://claude.ai/chat/2",
    addedAt: Date.UTC(2026, 11, 7),
    messages: [
      { id: "1", role: "user", order: 0, content: "When was Rome founded?" },
      {
        id: "2",
        role: "assistant",
        order: 1,
        content: "Traditionally 753 BC.",
      },
    ],
    images: [
      {
        path: "images/image-001.png",
        mimeType: "image/png",
        base64: PNG,
        sizeBytes: 70,
      },
    ],
  },
];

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

beforeEach(() => {
  vi.stubGlobal("chrome", {
    runtime: { getURL: (path: string) => `ext:///${path}` },
    storage: {
      sync: {
        get: vi.fn(async (defaults: Record<string, unknown>) => defaults),
      },
    },
  });
  vi.stubGlobal(
    "fetch",
    async (url: string) =>
      new Response(readFileSync(`public/${url.replace("ext:///", "")}`)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("collectionDocument", () => {
  it("puts the chats one after another, each picture under a name of its own", () => {
    const { messages, images } = collectionDocument(ITEMS);

    expect(messages.map((message) => message.order)).toEqual([0, 1, 2, 3]);
    expect(messages[0].content).toContain("](images/1-image-001.png)");
    expect(messages[0].imagePaths).toEqual(["images/1-image-001.png"]);
    expect(images.map((image) => image.path)).toEqual([
      "images/1-image-001.png",
      "images/2-image-001.png",
    ]);
    expect(messages[0].chat).toBe(messages[1].chat);
    expect(messages[2].chat).toEqual({
      title: "Rome",
      url: "https://claude.ai/chat/2",
      addedAt: ITEMS[1].addedAt,
    });
  });
});

describe("a collection's file", () => {
  it("Markdown: lists the chats, then a heading per chat, each labeled for its site", async () => {
    const { messages } = collectionDocument(ITEMS);
    const markdown = await buildMarkdownFromMessages(messages, {
      tabTitle: "AI chats collection",
      tabUrl: undefined,
      properties: false,
    });

    expect(markdown).toContain(
      "## Contents\n\n1. ChatGPT: Rome\n2. Claude: Rome",
    );
    expect(markdown).toContain("# 1. ChatGPT: Rome");
    expect(markdown).toContain("https://claude.ai/chat/2");
    expect(markdown).toContain("## ChatGPT\n\nIn 753 BC.");
    expect(markdown).toContain("## Claude\n\nTraditionally 753 BC.");
  });

  it("Word: links each contents entry to its chat, which starts a page", async () => {
    const { messages, images } = collectionDocument(ITEMS);
    const files = await unzip(
      await buildDocxBlob(messages, images, DEFAULT_SETTINGS, {
        tabTitle: "AI chats collection",
        tabUrl: undefined,
      }),
    );
    const document = files.get("word/document.xml") ?? "";

    expect(
      new DOMParser()
        .parseFromString(document, "application/xml")
        .querySelector("parsererror"),
    ).toBeNull();
    expect(document).toContain('<w:hyperlink w:anchor="chat_1"');
    expect(document).toContain('<w:hyperlink w:anchor="chat_2"');
    expect(document).toMatch(
      /<w:pPr><w:pStyle w:val="Title"\/><w:pageBreakBefore\/><w:outlineLvl w:val="0"\/><\/w:pPr><w:bookmarkStart w:id="\d+" w:name="chat_2"\/>/,
    );
    expect(
      [...files.keys()].filter((name) => name.startsWith("word/media/")),
    ).toHaveLength(1);
  });

  it("PDF: has a table of contents with a jump to each chat", async () => {
    // jsdom can't decode pictures, so the PDF goes without
    const { messages } = collectionDocument(ITEMS);
    const blob = await buildPdfBlob(
      messages,
      [],
      DEFAULT_SETTINGS,
      "AI chats collection",
      undefined,
    );
    const pdf = new TextDecoder("latin1").decode(
      new Uint8Array(await blob.arrayBuffer()),
    );

    expect([
      ...pdf.matchAll(/\/Subtype \/Link [^>]*\/Dest \[\d+ 0 R \/XYZ/g),
    ]).toHaveLength(2);
    expect(pdf).toContain("/URI (https://claude.ai/chat/2)");
  });
});
