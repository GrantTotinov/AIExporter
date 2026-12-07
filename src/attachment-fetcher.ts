/*
 * =========================================================
 * AI Exporter - attachment-fetcher.ts
 * =========================================================
 *
 * Downloads a file the chat shows - a picture someone uploaded, a
 * generated one, later the files themselves - for the content
 * script, whichever way the site lets it be read:
 *
 *   1. from the chat page itself, first without the person's
 *      session and then, where the caller allows it, with it;
 *   2. through the background page, which may reach the file's
 *      host when the person allowed AI Exporter to (an optional
 *      permission, see FETCH_ATTACHMENT in background.ts) - a
 *      host whose files need the person's session but don't let
 *      the chat page read them, like Gemini's uploads;
 *   3. from the picture on the page, when it's on screen already
 *      and the browser lets a canvas read it back.
 *
 * Each address is tried in turn; the first that works wins, and
 * the error from the first one says why when none does.
 *
 * Imported only by content.ts, so Rollup inlines it into
 * content.js - see the top of claude-conversation.ts.
 */

export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;

export interface FetchedAttachment {
  base64: string;
  mimeType: string;
  sizeBytes: number;
}

export interface AttachmentPolicy {
  /* Try again with the person's session (cookies) when refused without */
  withSession?: boolean;
  /* Ask the background page when the chat page can't read it */
  background?: boolean;
  /* Take the picture from the page when it's on screen */
  fromPage?: boolean;
}

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)),
    );
  }

  return btoa(binary);
}

function checkedSize(sizeBytes: number): number {
  if (sizeBytes === 0 || sizeBytes > MAX_ATTACHMENT_BYTES) {
    throw new Error("The file is empty or larger than the 8 MB export limit.");
  }

  return sizeBytes;
}

async function fromResponse(response: Response): Promise<FetchedAttachment> {
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${response.statusText}`);
  }

  if (Number(response.headers.get("content-length") ?? 0) > MAX_ATTACHMENT_BYTES) {
    throw new Error("The file is larger than the 8 MB export limit.");
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  return {
    base64: bytesToBase64(bytes),
    mimeType: response.headers.get("content-type") ?? "",
    sizeBytes: checkedSize(bytes.byteLength),
  };
}

async function fromChatPage(
  url: string,
  withSession: boolean,
): Promise<FetchedAttachment> {
  let firstError: unknown;

  for (const credentials of withSession ? (["omit", "include"] as const) : (["omit"] as const)) {
    try {
      return await fromResponse(await fetch(url, { method: "GET", credentials }));
    } catch (error) {
      firstError ??= error;
    }
  }

  throw firstError;
}

async function fromBackground(url: string): Promise<FetchedAttachment> {
  const response: unknown = await chrome.runtime.sendMessage({
    type: "FETCH_ATTACHMENT",
    url,
  });
  const result = response as
    | { success?: boolean; data?: Partial<FetchedAttachment>; error?: string }
    | undefined;
  const data = result?.data;

  if (
    !result?.success ||
    typeof data?.base64 !== "string" ||
    typeof data.mimeType !== "string" ||
    typeof data.sizeBytes !== "number" ||
    // A repeated group would overflow the regex engine's stack on a
    // picture of a few megabytes (see background.ts).
    !/^[A-Za-z0-9+/]*={0,2}$/.test(data.base64) ||
    data.base64.length !== Math.ceil(data.sizeBytes / 3) * 4
  ) {
    throw new Error(result?.error ?? "The background page couldn't download it.");
  }

  return {
    base64: data.base64,
    mimeType: data.mimeType,
    sizeBytes: checkedSize(data.sizeBytes),
  };
}

/*
 * Google's image addresses end in their size and format
 * ("...=s1024-rj"): the page may show the same picture at another
 * size than the address the chat's data gives.
 */
export function sameImageAddress(a: string, b: string): boolean {
  const key = (url: string) => url.replace(/=[\w-]*$/, "");

  return a === b || key(a) === key(b);
}

async function fromPicture(url: string): Promise<FetchedAttachment> {
  const image = Array.from(document.images).find(
    (candidate) =>
      candidate.complete &&
      candidate.naturalWidth > 0 &&
      sameImageAddress(candidate.currentSrc || candidate.src, url),
  );

  if (!image) {
    throw new Error("The picture isn't on the page.");
  }

  const canvas = document.createElement("canvas");

  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext("2d")?.drawImage(image, 0, 0);

  // A picture from a host that didn't allow it leaves the canvas
  // unreadable: toBlob throws a SecurityError.
  const blob = await new Promise<Blob | null>((resolve, reject) => {
    try {
      canvas.toBlob(resolve, "image/png");
    } catch (error) {
      reject(error);
    }
  });

  if (!blob) {
    throw new Error("The picture couldn't be read from the page.");
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());

  return {
    base64: bytesToBase64(bytes),
    mimeType: "image/png",
    sizeBytes: checkedSize(bytes.byteLength),
  };
}

export async function fetchAttachment(
  urls: string[],
  policy: AttachmentPolicy = {},
): Promise<FetchedAttachment> {
  let firstError: unknown;
  const attempts: ((url: string) => Promise<FetchedAttachment>)[] = [
    (url) => fromChatPage(url, policy.withSession === true),
    ...(policy.background ? [fromBackground] : []),
    ...(policy.fromPage ? [fromPicture] : []),
  ];

  for (const url of new Set(urls)) {
    for (const attempt of attempts) {
      try {
        return await attempt(url);
      } catch (error) {
        firstError ??= error;
      }
    }
  }

  throw firstError instanceof Error
    ? firstError
    : new Error("The file couldn't be downloaded.");
}

/*
 * An uploaded file's name as saved in the ZIP and written in a
 * Markdown link: letters, digits, ".", "_" and "-" only, no
 * leading dot, and "notes-2.txt" for a second "notes.txt".
 */
export function uniqueAttachmentName(name: string, taken: Set<string>): string {
  const safe =
    name
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}._-]+/gu, "_")
      .replace(/^[._]+/, "")
      .slice(-100) || "file";
  const dot = safe.lastIndexOf(".");
  const [stem, extension] =
    dot > 0 ? [safe.slice(0, dot), safe.slice(dot)] : [safe, ""];
  let unique = safe;

  for (let copy = 2; taken.has(unique.toLowerCase()); copy++) {
    unique = `${stem}-${copy}${extension}`;
  }

  taken.add(unique.toLowerCase());

  return unique;
}
