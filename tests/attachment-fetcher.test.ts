// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchAttachment,
  sameImageAddress,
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
