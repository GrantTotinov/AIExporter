// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchAttachment,
  sameImageAddress,
  uniqueAttachmentName,
} from "../src/attachment-fetcher";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAttachment", () => {
  it("asks the background page when the chat page can't read the file", async () => {
    // Refused without the session, blocked (CORS) with it
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 403 }))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const sendMessage = vi.fn(async () => ({
      success: true,
      data: { base64: "iVBORwECAwQ=", mimeType: "image/png", sizeBytes: 8 },
    }));

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("chrome", { runtime: { sendMessage } });

    await expect(
      fetchAttachment(["https://lh3.googleusercontent.com/gg/cat"], {
        withSession: true,
        background: true,
      }),
    ).resolves.toEqual({ base64: "iVBORwECAwQ=", mimeType: "image/png", sizeBytes: 8 });
    expect(fetchMock.mock.calls.map(([, init]) => init.credentials)).toEqual(["omit", "include"]);
    expect(sendMessage).toHaveBeenCalledWith({
      type: "FETCH_ATTACHMENT",
      url: "https://lh3.googleusercontent.com/gg/cat",
    });
  });

  it("tries the next address, and never sends the session unless allowed to", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response(PNG, { headers: { "content-type": "image/png" } }));

    vi.stubGlobal("fetch", fetchMock);

    const file = await fetchAttachment(["https://a.example/1", "https://a.example/2"]);

    expect(file.sizeBytes).toBe(8);
    expect(fetchMock.mock.calls.map(([url, init]) => [url, init.credentials])).toEqual([
      ["https://a.example/1", "omit"],
      ["https://a.example/2", "omit"],
    ]);
  });

  it("says why when nothing works, and refuses a forged background answer", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403, statusText: "Forbidden" })));
    vi.stubGlobal("chrome", {
      runtime: {
        sendMessage: vi.fn(async () => ({
          success: true,
          data: { base64: "not base64!", mimeType: "image/png", sizeBytes: 8 },
        })),
      },
    });

    await expect(
      fetchAttachment(["https://lh3.googleusercontent.com/gg/x"], { background: true, fromPage: true }),
    ).rejects.toThrow("Download failed: 403 Forbidden");
  });

  it("knows a Google picture at another size is the same picture", () => {
    expect(
      sameImageAddress(
        "https://lh3.googleusercontent.com/gg/AbC-1=s1024-rj",
        "https://lh3.googleusercontent.com/gg/AbC-1",
      ),
    ).toBe(true);
    expect(
      sameImageAddress("https://lh3.googleusercontent.com/gg/AbC", "https://lh3.googleusercontent.com/gg/XyZ"),
    ).toBe(false);
  });
});

describe("fetchAttachment: the picture already on the page", () => {
  const URL_SHOWN = "https://lh3.googleusercontent.com/gg/cat=s512";
  const URL_ASKED = "https://lh3.googleusercontent.com/gg/cat=s0";

  function showPicture(): void {
    const image = document.createElement("img");

    image.src = URL_SHOWN;
    Object.defineProperty(image, "complete", { value: true });
    Object.defineProperty(image, "naturalWidth", { value: 2 });
    Object.defineProperty(image, "naturalHeight", { value: 3 });
    document.body.append(image);
  }

  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("draws it on a canvas when no fetch can read it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
    showPicture();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback) {
      callback(new Blob([PNG], { type: "image/png" }));
    });

    const file = await fetchAttachment([URL_ASKED], { fromPage: true });

    expect(file).toMatchObject({ mimeType: "image/png", sizeBytes: 8 });
  });

  it("gives the first error when the canvas is tainted", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403, statusText: "Forbidden" })));
    showPicture();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(() => {
      throw new DOMException("Tainted canvases may not be exported.", "SecurityError");
    });

    await expect(fetchAttachment([URL_ASKED], { fromPage: true })).rejects.toThrow(/403/);
  });

  it("doesn't use a picture of another address", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    showPicture();
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob");

    await expect(
      fetchAttachment(["https://lh3.googleusercontent.com/gg/dog"], { fromPage: true }),
    ).rejects.toThrow();
    expect(toBlob).not.toHaveBeenCalled();
  });
});

describe("uniqueAttachmentName", () => {
  it("makes a name safe for a ZIP path and a Markdown link", () => {
    const taken = new Set<string>();

    expect(uniqueAttachmentName("../../evil.txt", taken)).toBe("evil.txt");
    expect(uniqueAttachmentName("доклад (1).md", taken)).toBe("доклад_1_.md");
    expect(uniqueAttachmentName("", taken)).toBe("file");
    expect(uniqueAttachmentName(".env", taken)).toBe("env");
    expect(uniqueAttachmentName(`${"a".repeat(300)}.csv`, taken)).toMatch(/^a{96}\.csv$/);
  });

  it("numbers a second file of the same name, whatever its case", () => {
    const taken = new Set<string>();

    expect(uniqueAttachmentName("Notes.txt", taken)).toBe("Notes.txt");
    expect(uniqueAttachmentName("notes.txt", taken)).toBe("notes-2.txt");
    expect(uniqueAttachmentName("notes.txt", taken)).toBe("notes-3.txt");
    expect(uniqueAttachmentName("README", taken)).toBe("README");
    expect(uniqueAttachmentName("readme", taken)).toBe("readme-2");
  });
});
