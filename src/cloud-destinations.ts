/*
 * =========================================================
 * AI Exporter - cloud-destinations.ts
 * =========================================================
 *
 * Cloud storage every exported file is saved to as well, once the
 * person connects one in Settings. Each destination is one adapter
 * - its hosts, how to connect, how to upload - so Google Drive,
 * Dropbox or OneDrive can be added next to Drime Cloud the same
 * way. background.ts uploads each download to every connected one
 * (see uploadToCloudDestinations).
 *
 * Hosts are optional permissions, asked for when the person
 * connects, so nobody else is asked to allow them.
 */
import { copyToArrayBuffer } from "./zip.ts";

export interface CloudDestination {
  id: string;
  name: string;
  hostPermissions: string[];
  /* Checks the token, keeps it, and answers who it belongs to */
  connect(token: string): Promise<string>;
  disconnect(): Promise<void>;
  /* Who it's connected as, or null when it isn't */
  account(): Promise<string | null>;
  upload(file: { name: string; mimeType: string; bytes: Uint8Array }): Promise<void>;
}

/*
 * ---------------------------------------------------------
 * DRIME CLOUD
 * ---------------------------------------------------------
 *
 * https://docs.drime.cloud - a personal access token, made under
 * Account settings > Developers, sent as "Authorization: Bearer".
 * A file under 5 MB uploads in three steps:
 *
 *   POST /s3/simple/presign {filename, mime, size, extension}
 *     -> {url, key}, a presigned URL on Cloudflare R2
 *   PUT  the bytes to that URL (Content-Type, no token)
 *   POST /s3/entries {filename: last part of key, size,
 *     clientName, clientMime, clientExtension} -> {fileEntry}
 *
 * ponytail: no multipart upload, so files of 5 MB or more fail
 * with a message; add /s3/multipart/* when someone needs them.
 */
const DRIME_API = "https://app.drime.cloud/api/v1";
const DRIME_TOKEN_KEY = "drimeToken";
const DRIME_ACCOUNT_KEY = "drimeAccount";
const DRIME_MAX_BYTES = 5 * 1024 * 1024;
const DRIME_STORAGE_HOST_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.r2\.cloudflarestorage\.com$/i;

async function drimeRequest(
  path: string,
  token: string,
  body?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await fetch(`${DRIME_API}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    const message = typeof data.message === "string" ? data.message : "";

    throw new Error(
      response.status === 401
        ? "Drime Cloud didn't accept the token."
        : `Drime Cloud: ${message || `request failed (${response.status})`}`,
    );
  }

  return data;
}

async function drimeToken(): Promise<string | null> {
  const stored = await chrome.storage.local.get(DRIME_TOKEN_KEY);
  const token = stored[DRIME_TOKEN_KEY];

  return typeof token === "string" && token ? token : null;
}

export const drime: CloudDestination = {
  id: "drime",
  name: "Drime Cloud",
  hostPermissions: [
    "https://app.drime.cloud/*",
    "https://*.r2.cloudflarestorage.com/*",
  ],

  async connect(token) {
    const data = await drimeRequest("/users/me", token);
    const user = (data.user ?? {}) as Record<string, unknown>;
    const account = [user.email, user.display_name].find(
      (value): value is string => typeof value === "string" && value !== "",
    ) ?? "";

    await chrome.storage.local.set({
      [DRIME_TOKEN_KEY]: token,
      [DRIME_ACCOUNT_KEY]: account,
    });

    return account;
  },

  async disconnect() {
    await chrome.storage.local.remove([DRIME_TOKEN_KEY, DRIME_ACCOUNT_KEY]);
  },

  async account() {
    const stored = await chrome.storage.local.get([DRIME_TOKEN_KEY, DRIME_ACCOUNT_KEY]);

    return typeof stored[DRIME_TOKEN_KEY] === "string" && stored[DRIME_TOKEN_KEY]
      ? String(stored[DRIME_ACCOUNT_KEY] ?? "")
      : null;
  },

  async upload({ name, mimeType, bytes }) {
    const token = await drimeToken();

    if (!token) {
      throw new Error("Drime Cloud isn't connected.");
    }

    if (bytes.length >= DRIME_MAX_BYTES) {
      throw new Error("Drime Cloud: files of 5 MB or more can't be uploaded yet.");
    }

    const extension = name.match(/\.([A-Za-z0-9]+)$/)?.[1]?.toLowerCase() ?? "";
    const mime = mimeType || "application/octet-stream";
    const presigned = await drimeRequest("/s3/simple/presign", token, {
      filename: name,
      mime,
      size: bytes.length,
      extension,
      workspaceId: 0,
    });
    const url = typeof presigned.url === "string" ? new URL(presigned.url) : null;
    const key = typeof presigned.key === "string" ? presigned.key.split("/").pop() : "";

    // The file goes only to Drime's own storage, and without the token
    if (!url || url.protocol !== "https:" || !DRIME_STORAGE_HOST_RE.test(url.hostname) || !key) {
      throw new Error("Drime Cloud sent an unexpected upload address.");
    }

    const stored = await fetch(url.href, {
      method: "PUT",
      headers: { "Content-Type": mime },
      body: copyToArrayBuffer(bytes),
      credentials: "omit",
    });

    if (!stored.ok) {
      throw new Error(`Drime Cloud: upload failed (${stored.status})`);
    }

    await drimeRequest("/s3/entries", token, {
      filename: key,
      size: bytes.length,
      clientName: name,
      clientMime: mime,
      clientExtension: extension,
      workspaceId: 0,
      parentId: null,
    });
  },
};

export const CLOUD_DESTINATIONS: CloudDestination[] = [drime];

/*
 * Saves a downloaded export to every connected destination whose
 * hosts the person allowed; answers one error message per
 * destination that failed (none: all saved, or none connected).
 * Never throws: the download itself has already started.
 */
export async function uploadToCloudDestinations(file: {
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}): Promise<string[]> {
  const errors: string[] = [];

  for (const destination of CLOUD_DESTINATIONS) {
    try {
      if ((await destination.account()) === null) {
        continue;
      }

      if (!(await chrome.permissions.contains({ origins: destination.hostPermissions }))) {
        throw new Error(`${destination.name} isn't allowed - reconnect it in Settings.`);
      }

      await destination.upload(file);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  return errors;
}
