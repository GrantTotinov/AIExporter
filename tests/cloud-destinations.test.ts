import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drime, uploadToCloudDestinations } from "../src/cloud-destinations";

const API = "https://app.drime.cloud/api/v1";
const STORAGE_URL =
  "https://drimestorage.abc.r2.cloudflarestorage.com/uploads/u1/u2?X-Amz-Signature=x";

let stored: Record<string, unknown>;
let allowed: boolean;
const fetchMock = vi.fn();

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status });
}

function serveDrime(uploadUrl = STORAGE_URL): void {
  fetchMock.mockImplementation(async (url: string) => {
    if (url === `${API}/users/me`) {
      return json({ user: { id: 1, email: "me@example.com" }, status: "success" });
    }
    if (url === `${API}/s3/simple/presign`) {
      return json({ url: uploadUrl, key: "uploads/u1/u2", acl: "private", status: "success" });
    }
    if (url.startsWith("https://drimestorage.")) {
      return new Response(null, { status: 200 });
    }
    if (url === `${API}/s3/entries`) {
      return json({ fileEntry: { id: 5 }, status: "success" });
    }
    throw new Error(`unexpected ${url}`);
  });
}

const FILE = { name: "chat.pdf", mimeType: "application/pdf", bytes: new Uint8Array([1, 2, 3]) };

beforeEach(() => {
  stored = {};
  allowed = true;
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("chrome", {
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          Object.fromEntries([keys].flat().filter((key) => key in stored).map((key) => [key, stored[key]])),
        set: async (values: Record<string, unknown>) => Object.assign(stored, values),
        remove: async (keys: string | string[]) => [keys].flat().forEach((key) => delete stored[key]),
      },
    },
    permissions: { contains: async () => allowed },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Drime Cloud", () => {
  it("checks the token with /users/me and keeps it", async () => {
    serveDrime();

    await expect(drime.connect("tok")).resolves.toBe("me@example.com");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer tok");
    await expect(drime.account()).resolves.toBe("me@example.com");

    await drime.disconnect();
    await expect(drime.account()).resolves.toBeNull();
  });

  it("uploads in three steps, never sending the token to the storage host", async () => {
    serveDrime();
    await drime.connect("tok");
    fetchMock.mockClear();

    await expect(uploadToCloudDestinations(FILE)).resolves.toEqual([]);

    const [presign, put, entry] = fetchMock.mock.calls;

    expect(JSON.parse(presign[1].body)).toEqual({
      filename: "chat.pdf",
      mime: "application/pdf",
      size: 3,
      extension: "pdf",
      workspaceId: 0,
    });
    expect(put[0]).toBe(STORAGE_URL);
    expect(put[1]).toMatchObject({ method: "PUT", headers: { "Content-Type": "application/pdf" } });
    expect(put[1].headers.Authorization).toBeUndefined();
    expect(JSON.parse(entry[1].body)).toEqual({
      filename: "u2",
      size: 3,
      clientName: "chat.pdf",
      clientMime: "application/pdf",
      clientExtension: "pdf",
      workspaceId: 0,
      parentId: null,
    });
  });

  it("sends the file nowhere but Drime's storage", async () => {
    serveDrime("https://evil.example.com/upload");
    await drime.connect("tok");

    const errors = await uploadToCloudDestinations(FILE);

    expect(errors).toEqual(["Drime Cloud sent an unexpected upload address."]);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("evil"))).toBe(false);
  });

  it("says files of 5 MB or more can't go yet", async () => {
    serveDrime();
    await drime.connect("tok");

    const errors = await uploadToCloudDestinations({ ...FILE, bytes: new Uint8Array(5 * 1024 * 1024) });

    expect(errors[0]).toMatch(/5 MB/);
  });

  it("uploads nothing when not connected, and asks to reconnect when not allowed", async () => {
    serveDrime();

    await expect(uploadToCloudDestinations(FILE)).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    await drime.connect("tok");
    allowed = false;
    fetchMock.mockClear();

    expect((await uploadToCloudDestinations(FILE))[0]).toMatch(/reconnect/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
