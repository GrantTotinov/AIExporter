/*
 * =========================================================
 * AI Exporter - cloud-destinations.ts
 * =========================================================
 *
 * Cloud storage every exported file is saved to as well, once the
 * person connects one in Settings. Each destination is one adapter
 * - its hosts, how to connect, how to upload - so Dropbox or
 * OneDrive can be added next to Drime Cloud and Google Drive the
 * same way. background.ts uploads each download to every connected
 * one (see uploadToCloudDestinations).
 *
 * Google Drive does more than keep copies: the popup's "Save to
 * Google Drive instead" makes a chat a Google Doc, and the
 * automatic backup keeps one Google Doc per chat up to date (see
 * GOOGLE DRIVE below).
 *
 * Hosts are optional permissions, asked for when the person
 * connects, so nobody else is asked to allow them.
 */
import { copyToArrayBuffer } from "./zip.ts";
import { t } from "./i18n.ts";

export interface CloudDestination {
  id: string;
  name: string;
  hostPermissions: string[];
  /* Checks the token (or signs in), keeps it, and answers who it belongs to */
  connect(token?: string): Promise<string>;
  disconnect(): Promise<void>;
  /* Who it's connected as, or null when it isn't */
  account(): Promise<string | null>;
  /* Whether every download goes there too; without it, it always does */
  copiesDownloads?(): Promise<boolean>;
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

  async connect(token = "") {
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

/*
 * ---------------------------------------------------------
 * GOOGLE DRIVE
 * ---------------------------------------------------------
 *
 * Sign-in: the browser's identity.launchWebAuthFlow, which Chrome,
 * Edge and Firefox all have (getAuthToken is Chrome's only). Each
 * browser hands back its own redirect address, getRedirectURL():
 * https://<extension id>.chromiumapp.org/ in Chrome and Edge,
 * https://<hash>.extensions.allizom.org/ in Firefox - all of them
 * listed on one "Web application" OAuth client. Google answers with
 * the token in that address (response_type=token): an hour's
 * access, kept in chrome.storage.local, renewed without a window
 * (prompt=none) while the browser is signed in to that Google
 * account. When that fails, the person signs in again from Settings
 * or the popup - a backup never opens a window.
 *
 * ponytail: the token response, no refresh token. Google calls it
 * legacy but has set no end date; its code flow with PKCE is
 * documented without a client secret only for desktop clients,
 * whose loopback redirect Chrome's launchWebAuthFlow doesn't catch.
 * Move to the code flow if Google drops the token response.
 *
 * Scope drive.file only (non-sensitive): AI Exporter sees just the
 * files and folders it made. So it can't list the person's own
 * folders; it makes "AI Exporter/<site>/" and remembers the folder
 * by its id, and by a mark (appProperties) that a rename doesn't
 * change - another computer, or a reinstall, finds it by that mark.
 *
 * Every request says it handles shared drives (supportsAllDrives):
 * a company may move the folder into one, and Drive answers "not
 * found" for its files to an app that doesn't say so.
 *
 * Uploads are resumable (two requests), which works for any size.
 * A Google Doc is made by giving the Docs type: Drive converts the
 * upload (Word or HTML), and uploading again into the same file
 * replaces its whole content and keeps its id and link.
 */
/*
 * The OAuth client's id, from Google Cloud > Google Auth Platform >
 * Clients (see Readme.md, "Saving to Google Drive"). It isn't a
 * secret: Google shows it on its sign-in page.
 */
export const GOOGLE_OAUTH = {
  clientId: "969084635293-adm61d44el2oli5kpemoutros7gl2cat.apps.googleusercontent.com",
};

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const DRIVE_UPLOAD_PREFIX = `${DRIVE_UPLOAD}?`;
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const GOOGLE_DOC_MIME = "application/vnd.google-apps.document";
const FOLDER_MIME = "application/vnd.google-apps.folder";

const DRIVE_SESSION_KEY = "googleDrive";
const DRIVE_COPIES_KEY = "googleDriveCopies";
const DRIVE_FOLDERS_KEY = "googleDriveFolders";
/* The automatic backup's Google Docs: "<site>:<conversationId>" -> file id */
export const DRIVE_BACKUP_FILES_KEY = "googleDriveBackupFiles";
/* The popup's Google Docs, and their uploaded files: chat address -> file id */
export const DRIVE_SAVED_FILES_KEY = "googleDriveSavedFiles";
/* Renewed this long before it runs out */
const TOKEN_MARGIN_MS = 60_000;
/* A silent renewal Google doesn't answer by then needs the person */
const SILENT_SIGN_IN_MS = 15_000;

/* The folder AI Exporter makes in the person's Drive */
export const DRIVE_FOLDER = "AI Exporter";

interface DriveSession {
  token: string;
  expiresAt: number;
  account: string;
}

export interface DriveFile {
  id: string;
  webViewLink?: string;
  trashed?: boolean;
}

/* The token ran out and Google wants the person: Settings or the popup */
export class DriveSignInError extends Error {
  constructor() {
    super(t("drive.error.signIn"));
  }
}

/* A file or folder that's gone from Drive (deleted, or never AI Exporter's) */
class DriveNotFoundError extends Error {}

function storedRecord(value: unknown): Record<string, string> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, string>)
    : {};
}

async function loadDriveSession(): Promise<DriveSession | null> {
  const value = (await chrome.storage.local.get([DRIVE_SESSION_KEY]))[DRIVE_SESSION_KEY];
  const session = storedRecord(value) as unknown as Partial<DriveSession>;

  return typeof session.token === "string" && session.token
    ? {
        token: session.token,
        expiresAt: Number(session.expiresAt) || 0,
        account: typeof session.account === "string" ? session.account : "",
      }
    : null;
}

/*
 * One trip to Google's sign-in page. interactive: from a click in
 * Settings or the popup, showing the account chooser when no account
 * is known yet; otherwise silent, failing with DriveSignInError
 * where Google wants the person.
 */
async function authorize(
  interactive: boolean,
  account: string,
): Promise<Pick<DriveSession, "token" | "expiresAt">> {
  if (!GOOGLE_OAUTH.clientId) {
    throw new Error(t("drive.error.notSetUp"));
  }

  if (!chrome.identity?.launchWebAuthFlow) {
    throw new Error(t("drive.error.permission"));
  }

  const state = crypto.randomUUID();
  const redirect = chrome.identity.getRedirectURL();
  const url = new URL(GOOGLE_AUTH_URL);

  url.search = new URLSearchParams({
    client_id: GOOGLE_OAUTH.clientId,
    redirect_uri: redirect,
    response_type: "token",
    scope: DRIVE_SCOPE,
    state,
    ...(!interactive ? { prompt: "none" } : account ? {} : { prompt: "select_account" }),
    ...(account ? { login_hint: account } : {}),
  }).toString();

  /*
   * Chrome ends a silent flow as soon as a page loads; Google's may
   * redirect from a script, so it gets a moment. Firefox doesn't know
   * these options and refuses them.
   */
  const waitForScripts =
    !interactive && redirect.includes(".chromiumapp.org")
      ? { abortOnLoadForNonInteractive: false, timeoutMsForNonInteractive: SILENT_SIGN_IN_MS }
      : {};
  let answer: string | undefined;

  try {
    answer = await chrome.identity.launchWebAuthFlow({
      url: url.href,
      interactive,
      ...waitForScripts,
    });
  } catch (error) {
    if (!interactive) {
      throw new DriveSignInError();
    }

    throw new Error(t("drive.error.cancelled"), { cause: error });
  }

  const params = new URLSearchParams(new URL(answer ?? redirect).hash.slice(1));
  const token = params.get("access_token");
  const scopes = params.get("scope");

  if (params.get("state") !== state || params.has("error") || !token) {
    if (!interactive) {
      throw new DriveSignInError();
    }

    throw new Error(
      t(params.get("error") === "access_denied" ? "drive.error.denied" : "drive.error.cancelled"),
    );
  }

  // Google lets the person untick the Drive box on its consent page
  if (scopes !== null && !scopes.split(" ").includes(DRIVE_SCOPE)) {
    throw new Error(t("drive.error.scope"));
  }

  return {
    token,
    expiresAt: Date.now() + (Number(params.get("expires_in")) || 3600) * 1000,
  };
}

async function accessToken(renew: boolean): Promise<string> {
  const session = await loadDriveSession();

  if (!session) {
    throw new Error(t("drive.error.notConnected"));
  }

  if (!renew && session.expiresAt - TOKEN_MARGIN_MS > Date.now()) {
    return session.token;
  }

  const fresh = await authorize(false, session.account);

  await chrome.storage.local.set({ [DRIVE_SESSION_KEY]: { ...session, ...fresh } });

  return fresh.token;
}

async function driveError(response: Response): Promise<Error> {
  const data = storedRecord(await response.json().catch(() => ({})));
  const error = storedRecord(data.error);
  const reasons = (Array.isArray(error.errors) ? error.errors : []).map((item: unknown) =>
    String(storedRecord(item).reason ?? ""),
  );
  const message = typeof error.message === "string" ? error.message : "";

  if (response.status === 404) {
    return new DriveNotFoundError(message || "Not found");
  }

  if (reasons.includes("storageQuotaExceeded")) {
    return new Error(t("drive.error.quota"));
  }

  if (
    response.status === 429 ||
    reasons.some((reason) => /rateLimitExceeded$/i.test(reason))
  ) {
    return new Error(t("drive.error.rate"));
  }

  return new Error(
    t("drive.error.failed", { error: message || String(response.status) }),
  );
}

/* A Drive request with the token; one that's turned down renews it once */
async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const token = await accessToken(attempt > 0);
    let response: Response;

    try {
      response = await fetch(url, {
        ...init,
        headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
        credentials: "omit",
      });
    } catch (error) {
      throw new Error(t("drive.error.offline"), { cause: error });
    }

    if (response.status === 401 && attempt === 0) {
      continue;
    }

    if (response.status === 401) {
      throw new DriveSignInError();
    }

    if (!response.ok) {
      throw await driveError(response);
    }

    return response;
  }
}

function driveQuery(params: Record<string, string>): string {
  return new URLSearchParams({ ...params, supportsAllDrives: "true" }).toString();
}

/*
 * The value a file is marked with: Drive keeps at most 124 bytes for
 * a property's key and value together, so a long one is hashed.
 */
async function markValue(value: string): Promise<string> {
  if (new TextEncoder().encode(value).length <= 100) {
    return value;
  }

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

  return `sha256:${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/* The file AI Exporter marked with this key and value, if Drive still has it */
async function findMarked(key: string, value: string): Promise<string | null> {
  const quoted = value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const response = await driveFetch(
    `${DRIVE_API}/files?${driveQuery({
      q: `appProperties has { key='${key}' and value='${quoted}' } and trashed=false`,
      fields: "files(id)",
      pageSize: "1",
      corpora: "allDrives",
      includeItemsFromAllDrives: "true",
    })}`,
  );
  const files = ((await response.json()) as { files?: { id?: unknown }[] }).files ?? [];

  return typeof files[0]?.id === "string" ? files[0].id : null;
}

/* Folders already checked in this page or worker, by path */
const liveFolders = new Map<string, string>();

async function isLiveFolder(id: string): Promise<boolean> {
  try {
    const response = await driveFetch(
      `${DRIVE_API}/files/${encodeURIComponent(id)}?${driveQuery({ fields: "trashed" })}`,
    );

    return ((await response.json()) as DriveFile).trashed !== true;
  } catch (error) {
    if (error instanceof DriveNotFoundError) {
      return false;
    }

    throw error;
  }
}

/*
 * The folder at this path ("AI Exporter", "ChatGPT"), made where
 * it's missing. One the person renamed or moved is still it; one
 * they deleted is made again.
 */
async function driveFolder(path: string[]): Promise<string> {
  let parent: string | null = null;

  for (let depth = 1; depth <= path.length; depth++) {
    const key = path.slice(0, depth).join("/");
    const cached = liveFolders.get(key);

    if (cached) {
      parent = cached;
      continue;
    }

    const known = storedRecord(
      (await chrome.storage.local.get([DRIVE_FOLDERS_KEY]))[DRIVE_FOLDERS_KEY],
    );
    let id: string | null = known[key] && (await isLiveFolder(known[key])) ? known[key] : null;

    id ??= await findMarked("aiExporterFolder", key);

    if (!id) {
      const response = await driveFetch(`${DRIVE_API}/files?${driveQuery({ fields: "id" })}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({
          name: path[depth - 1],
          mimeType: FOLDER_MIME,
          appProperties: { aiExporterFolder: key },
          ...(parent ? { parents: [parent] } : {}),
        }),
      });

      id = ((await response.json()) as DriveFile).id;
    }

    const stored = storedRecord(
      (await chrome.storage.local.get([DRIVE_FOLDERS_KEY]))[DRIVE_FOLDERS_KEY],
    );

    await chrome.storage.local.set({ [DRIVE_FOLDERS_KEY]: { ...stored, [key]: id } });
    liveFolders.set(key, id);
    parent = id;
  }

  return parent ?? "root";
}

function forgetFolders(path: string[]): void {
  for (let depth = 1; depth <= path.length; depth++) {
    liveFolders.delete(path.slice(0, depth).join("/"));
  }
}

/*
 * A resumable upload: the metadata first, then the bytes to the
 * address Drive answers with - which must be Drive's own.
 */
async function uploadToDrive(
  method: "POST" | "PATCH",
  fileId: string | null,
  metadata: Record<string, unknown>,
  blob: Blob,
): Promise<DriveFile> {
  const type = blob.type || "application/octet-stream";
  const start = await driveFetch(
    `${DRIVE_UPLOAD}${fileId ? `/${encodeURIComponent(fileId)}` : ""}?${driveQuery({
      uploadType: "resumable",
      fields: "id,webViewLink,trashed",
    })}`,
    {
      method,
      headers: {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": type,
      },
      body: JSON.stringify(metadata),
    },
  );
  const location = start.headers.get("Location") ?? "";

  if (!location.startsWith(DRIVE_UPLOAD_PREFIX) && !location.startsWith(`${DRIVE_UPLOAD}/`)) {
    throw new Error(t("drive.error.failed", { error: "upload address" }));
  }

  const done = await driveFetch(location, {
    method: "PUT",
    headers: { "Content-Type": type },
    body: blob,
  });

  return (await done.json()) as DriveFile;
}

/*
 * Saves a file into the folder at `folder` - as a Google Doc when
 * `convert` is set (the blob is Word or HTML). A folder deleted
 * meanwhile is made again.
 */
export async function saveToGoogleDrive(file: {
  folder: string[];
  name: string;
  blob: Blob;
  convert?: boolean;
  /* appProperties to find it by again */
  mark?: Record<string, string>;
}): Promise<DriveFile> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await uploadToDrive(
        "POST",
        null,
        {
          name: file.name,
          parents: [await driveFolder(file.folder)],
          ...(file.convert ? { mimeType: GOOGLE_DOC_MIME } : {}),
          ...(file.mark ? { appProperties: file.mark } : {}),
        },
        file.blob,
      );
    } catch (error) {
      if (!(error instanceof DriveNotFoundError) || attempt > 0) {
        throw error instanceof DriveNotFoundError
          ? new Error(t("drive.error.failed", { error: error.message }))
          : error;
      }

      forgetFolders(file.folder);
      await chrome.storage.local.remove(DRIVE_FOLDERS_KEY);
    }
  }
}

/*
 * Where a chat's file is remembered: its id in chrome.storage.local,
 * and the mark (appProperties) on it, which a reinstall finds again.
 */
const KEPT_FILES = {
  backup: { storageKey: DRIVE_BACKUP_FILES_KEY, mark: "aiExporterChat" },
  popup: { storageKey: DRIVE_SAVED_FILES_KEY, mark: "aiExporterDoc" },
} as const;

/*
 * A chat's one file in Drive: the same file each time it's saved
 * again, its whole content replaced, so its link stays the same.
 * One deleted or in the trash is made again. `updated`: it was there.
 */
export async function keepInGoogleDrive(file: {
  kind: keyof typeof KEPT_FILES;
  folder: string[];
  key: string;
  name: string;
  blob: Blob;
  convert: boolean;
}): Promise<DriveFile & { updated: boolean }> {
  const { storageKey, mark } = KEPT_FILES[file.kind];
  const value = await markValue(file.key);
  const files = storedRecord((await chrome.storage.local.get([storageKey]))[storageKey]);
  const known = files[file.key] ?? (await findMarked(mark, value));
  let saved: DriveFile | null = null;

  if (known) {
    try {
      saved = await uploadToDrive("PATCH", known, { name: file.name }, file.blob);
    } catch (error) {
      if (!(error instanceof DriveNotFoundError)) {
        throw error;
      }
    }
  }

  const updated = saved !== null && saved.trashed !== true;

  if (!updated) {
    saved = await saveToGoogleDrive({
      folder: file.folder,
      name: file.name,
      blob: file.blob,
      convert: file.convert,
      mark: { [mark]: value },
    });
  }

  const current = storedRecord((await chrome.storage.local.get([storageKey]))[storageKey]);

  await chrome.storage.local.set({ [storageKey]: { ...current, [file.key]: saved!.id } });

  return { ...saved!, updated };
}

/* The automatic backup's copy of one chat, a Google Doc made from its HTML */
export function backupToGoogleDrive(file: {
  folder: string[];
  key: string;
  name: string;
  html: Blob;
}): Promise<DriveFile> {
  return keepInGoogleDrive({ ...file, kind: "backup", blob: file.html, convert: true });
}

/*
 * Signs in from a click: in Settings, or the popup's "Sign in"
 * (run by background.ts, as the popup closes when Google's window
 * opens). Answers the Google account's email address.
 */
export async function signInToGoogleDrive(): Promise<string> {
  const previous = await loadDriveSession();
  const fresh = await authorize(true, previous?.account ?? "");

  await chrome.storage.local.set({
    [DRIVE_SESSION_KEY]: { account: previous?.account ?? "", ...fresh },
  });

  try {
    const response = await driveFetch(
      `${DRIVE_API}/about?fields=${encodeURIComponent("user(emailAddress,displayName)")}`,
    );
    const user = storedRecord(((await response.json()) as { user?: unknown }).user);
    const account = user.emailAddress || user.displayName || "";

    await chrome.storage.local.set({ [DRIVE_SESSION_KEY]: { account, ...fresh } });

    return account;
  } catch (error) {
    if (!previous) {
      await chrome.storage.local.remove(DRIVE_SESSION_KEY);
    }

    throw error;
  }
}

export const googleDrive: CloudDestination & {
  setCopiesDownloads(on: boolean): Promise<void>;
} = {
  id: "google-drive",
  name: "Google Drive",
  hostPermissions: ["https://www.googleapis.com/*"],

  connect() {
    return signInToGoogleDrive();
  },

  async disconnect() {
    const session = await loadDriveSession();

    await chrome.storage.local.remove([DRIVE_SESSION_KEY, DRIVE_COPIES_KEY]);

    // Google forgets the access too; nothing to wait for or read back
    if (session) {
      void fetch(`${GOOGLE_REVOKE_URL}?token=${encodeURIComponent(session.token)}`, {
        method: "POST",
        mode: "no-cors",
        credentials: "omit",
      }).catch(() => undefined);
    }
  },

  async account() {
    return (await loadDriveSession())?.account ?? null;
  },

  async copiesDownloads() {
    return (await chrome.storage.local.get([DRIVE_COPIES_KEY]))[DRIVE_COPIES_KEY] === true;
  },

  async setCopiesDownloads(on) {
    await chrome.storage.local.set({ [DRIVE_COPIES_KEY]: on });
  },

  /* A copy of a download, as it is, in the "AI Exporter" folder */
  async upload({ name, mimeType, bytes }) {
    await saveToGoogleDrive({
      folder: [DRIVE_FOLDER],
      name,
      blob: new Blob([copyToArrayBuffer(bytes)], { type: mimeType || "application/octet-stream" }),
    });
  },
};

export const CLOUD_DESTINATIONS: CloudDestination[] = [drime, googleDrive];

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
      if (
        (await destination.account()) === null ||
        (destination.copiesDownloads && !(await destination.copiesDownloads()))
      ) {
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
