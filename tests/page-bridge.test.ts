// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://chatgpt.com/c/0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b"}
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * page-bridge.ts runs in ChatGPT's MAIN world: it borrows the
 * auth headers from ChatGPT's own conversation request, then
 * fetches conversation pages for content.ts. These check the
 * page requests it makes - in particular the page size, since
 * every page is another sequential round trip.
 *
 * The bridge patches window.fetch when it loads, so it's loaded
 * once for the whole file; each test only swaps what the
 * captured "original" fetch answers.
 */

const CONVERSATION_ID = "0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
const fetchMock = vi.fn();
const posted: any[] = [];

function sendToBridge(data: Record<string, unknown>): void {
  const event = new Event("message");

  Object.defineProperties(event, {
    data: { value: { source: "AIExporter", ...data } },
    source: { value: window },
  });
  window.dispatchEvent(event);
}

async function bridgeReply(requestId: string): Promise<any> {
  await vi.waitFor(() =>
    expect(posted.some((message) => message.requestId === requestId)).toBe(
      true,
    ),
  );

  return posted.find((message) => message.requestId === requestId);
}

function requested(call: number): { url: URL; headers: Headers } {
  const [input, init] = fetchMock.mock.calls[call];

  return {
    url: new URL(String(input), "https://chatgpt.com"),
    headers: new Headers(init?.headers),
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("page-bridge.ts conversation pages", () => {
  beforeAll(async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(window, "postMessage").mockImplementation((message: unknown) => {
      posted.push(message);
    });
    vi.stubGlobal("fetch", fetchMock);

    await import("../src/page-bridge");

    // ChatGPT's own request - the bridge borrows its headers.
    fetchMock.mockResolvedValueOnce(jsonResponse({}));
    await window.fetch(
      `/backend-api/conversations/${CONVERSATION_ID}?include_has_versions=true&num_turns=10`,
      { headers: { authorization: "Bearer page-token" } },
    );
  });

  beforeEach(() => {
    fetchMock.mockReset();
    posted.length = 0;
  });

  afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks for 100 turns a page, with ChatGPT's own auth headers", async () => {
    const page = { messages: [], page_info: { has_previous_page: false } };
    fetchMock.mockResolvedValue(jsonResponse(page));

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "first-page",
      conversationId: CONVERSATION_ID,
      cursor: null,
    });

    expect(await bridgeReply("first-page")).toMatchObject({
      type: "AIExporter_API_RESPONSE",
      data: page,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const { url, headers } = requested(0);

    expect(url.pathname).toBe(`/backend-api/conversations/${CONVERSATION_ID}`);
    expect(url.searchParams.get("num_turns")).toBe("100");
    expect(url.searchParams.get("include_has_versions")).toBe("true");
    expect(headers.get("authorization")).toBe("Bearer page-token");
  });

  it("asks for older pages before the cursor, 100 turns at a time", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ messages: [] }));

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "older-page",
      conversationId: CONVERSATION_ID,
      cursor: "cursor-123",
    });

    await bridgeReply("older-page");

    const { url } = requested(0);

    expect(url.pathname).toBe(
      `/backend-api/conversations/${CONVERSATION_ID}/messages`,
    );
    expect(url.searchParams.get("before")).toBe("cursor-123");
    expect(url.searchParams.get("num_turns")).toBe("100");
  });

  it("falls back to the web app's 10 turns if the larger page is rejected", async () => {
    const page = { messages: [{ id: "a" }] };
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ detail: "num_turns too large" }, 422))
      .mockResolvedValueOnce(jsonResponse(page));

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "fallback",
      conversationId: CONVERSATION_ID,
      cursor: null,
    });

    expect(await bridgeReply("fallback")).toMatchObject({
      type: "AIExporter_API_RESPONSE",
      data: page,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requested(0).url.searchParams.get("num_turns")).toBe("100");
    expect(requested(1).url.searchParams.get("num_turns")).toBe("10");
  });

  it("asks a long chat 10 turns at a time once ChatGPT is too slow with 100", async () => {
    const longChat = "1b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
    const page = { messages: [{ id: "b" }] };
    fetchMock
      .mockRejectedValueOnce(new DOMException("signal timed out", "TimeoutError"))
      .mockResolvedValue(jsonResponse(page));

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "slow-first",
      conversationId: longChat,
      cursor: null,
    });

    expect(await bridgeReply("slow-first")).toMatchObject({
      type: "AIExporter_API_RESPONSE",
      data: page,
    });
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(requested(0).url.searchParams.get("num_turns")).toBe("100");
    expect(requested(1).url.searchParams.get("num_turns")).toBe("10");

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "slow-older",
      conversationId: longChat,
      cursor: "cursor-456",
    });

    await bridgeReply("slow-older");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(requested(2).url.searchParams.get("num_turns")).toBe("10");
  });

  it("says ChatGPT is slow when even 10 turns time out", async () => {
    fetchMock.mockRejectedValue(new DOMException("signal timed out", "TimeoutError"));

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "too-slow",
      conversationId: "2b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b",
      cursor: null,
    });

    expect(await bridgeReply("too-slow")).toMatchObject({
      type: "AIExporter_API_ERROR",
      error: expect.stringContaining("ChatGPT took more than a minute"),
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("doesn't retry other failures", async () => {
    fetchMock.mockResolvedValue(
      new Response("rate limited", { status: 429, statusText: "Too Many Requests" }),
    );

    sendToBridge({
      type: "AIExporter_API_REQUEST",
      requestId: "rate-limited",
      conversationId: CONVERSATION_ID,
      cursor: null,
    });

    expect(await bridgeReply("rate-limited")).toMatchObject({
      type: "AIExporter_API_ERROR",
      error: "ChatGPT API request failed: 429 Too Many Requests",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("lists the chats, the archived ones, the projects and a project's chats", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ items: [] })));

    const lists = [
      { list: "chats", offset: 100, limit: 100 },
      { list: "archived", offset: 0, limit: 100 },
      { list: "projects", offset: 0, limit: 50, cursor: "abc" },
      { list: "project", offset: 0, limit: 50, cursor: null, projectId: "g-p-123abc" },
      { list: "project", offset: 0, limit: 50, cursor: "next", projectId: "g-p-123abc" },
    ];

    for (const [index, list] of lists.entries()) {
      sendToBridge({ type: "AIExporter_LIST_REQUEST", requestId: `list-${index}`, ...list });
      expect(await bridgeReply(`list-${index}`)).toMatchObject({ type: "AIExporter_API_RESPONSE" });
    }

    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([
      "/backend-api/conversations?offset=100&limit=100&order=updated",
      "/backend-api/conversations?offset=0&limit=100&order=updated&is_archived=true",
      "/backend-api/gizmos/snorlax/sidebar?owned_only=true&conversations_per_gizmo=0&limit=50&cursor=abc",
      "/backend-api/gizmos/g-p-123abc/conversations?cursor=0&limit=50",
      "/backend-api/gizmos/g-p-123abc/conversations?cursor=next&limit=50",
    ]);
    expect(requested(0).headers.get("authorization")).toBe("Bearer page-token");
  });

  describe("an uploaded file", () => {
    const FILE_ID = "file_00000000446c81f4ad046c852f848d06";

    function answerFile(): void {
      fetchMock.mockImplementation((input: unknown) =>
        Promise.resolve(
          String(input).startsWith("/backend-api/")
            ? jsonResponse({
                status: "success",
                download_url: "https://files.oaiusercontent.com/file-abc?sig=1",
                file_name: "Trip plan.pdf",
              })
            : new Response("%PDF-1.4 trip plan", {
                headers: { "content-type": "application/pdf" },
              }),
        ),
      );
    }

    it("downloads a PDF when any file is asked for", async () => {
      answerFile();
      sendToBridge({
        type: "AIExporter_FILE_DOWNLOAD_REQUEST",
        requestId: "pdf",
        conversationId: CONVERSATION_ID,
        fileId: FILE_ID,
        scheme: "file-service",
        anyFile: true,
      });

      const reply = await bridgeReply("pdf");

      expect(reply.type).toBe("AIExporter_FILE_DOWNLOAD_RESPONSE");
      expect(reply.imageFile).toEqual({
        base64: btoa("%PDF-1.4 trip plan"),
        fileName: "Trip plan.pdf",
        mimeType: "application/pdf",
        sizeBytes: 18,
      });
      expect(requested(0).url.pathname).toBe(`/backend-api/files/${FILE_ID}/download`);
      // The file host gets no ChatGPT session.
      expect(requested(1).url.hostname).toBe("files.oaiusercontent.com");
      expect(fetchMock.mock.calls[1][1].credentials).toBe("omit");
    });

    it("still refuses a file that isn't a picture when a picture is asked for", async () => {
      answerFile();
      sendToBridge({
        type: "AIExporter_FILE_DOWNLOAD_REQUEST",
        requestId: "picture",
        conversationId: CONVERSATION_ID,
        fileId: FILE_ID,
        scheme: "file-service",
      });

      const reply = await bridgeReply("picture");

      expect(reply).toMatchObject({
        type: "AIExporter_API_ERROR",
        error: "ChatGPT returned a non-image attachment.",
      });
    });
  });

  it("ignores a list request it can't build safely", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ items: [] })));

    for (const bad of [
      { list: "project", offset: 0, limit: 50, projectId: "../../me" },
      { list: "project", offset: 0, limit: 100, projectId: "g-p-123abc" },
      { list: "everything", offset: 0, limit: 100 },
      { offset: 0, limit: 100 },
    ]) {
      sendToBridge({ type: "AIExporter_LIST_REQUEST", requestId: "bad", ...bad });
    }

    sendToBridge({ type: "AIExporter_LIST_REQUEST", requestId: "good", list: "chats", offset: 0, limit: 100 });
    await bridgeReply("good");

    expect(posted.some((message) => message.requestId === "bad")).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
