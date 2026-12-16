/*
 * A Google Drive that keeps its files in memory, answering fetch()
 * the way the Drive API v3 does for what cloud-destinations.ts asks:
 * about, files.list by appProperties, files.get, folder create, and
 * resumable uploads (create and update). Only the tokens in `tokens`
 * are accepted. Shared by google-drive.test.ts and background.test.ts.
 */
import { vi } from "vitest";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export interface FakeDriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents: string[];
  appProperties: Record<string, string>;
  trashed: boolean;
  /* The shared drive it's in, if any: hidden from apps that don't say they handle one */
  driveId?: string;
  /* What was uploaded last, and as what */
  content: string;
  bytes: Uint8Array;
  uploadedAs: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function driveError(status: number, reason: string, message: string): Response {
  return json({ error: { code: status, message, errors: [{ reason, message }] } }, status);
}

export function fakeDrive() {
  const files = new Map<string, FakeDriveFile>();
  const sessions = new Map<
    string,
    { fileId: string | null; metadata: Record<string, unknown>; type: string }
  >();
  let next = 1;

  const drive = {
    files,
    tokens: new Set(["tok1"]),
    /* Answers the bytes' PUT instead of saving them */
    failUpload: null as (() => Response) | null,
    /* Where Drive says to send the bytes */
    uploadAddress: (id: string): string =>
      `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${id}`,

    add(file: Partial<FakeDriveFile> & { name: string }): FakeDriveFile {
      const made: FakeDriveFile = {
        id: `f${next++}`,
        mimeType: "application/octet-stream",
        parents: [],
        appProperties: {},
        trashed: false,
        content: "",
        bytes: new Uint8Array(),
        uploadedAs: "",
        ...file,
      };

      files.set(made.id, made);
      return made;
    },

    folders(): FakeDriveFile[] {
      return [...files.values()].filter(
        (file) => file.mimeType === "application/vnd.google-apps.folder",
      );
    },

    documents(): FakeDriveFile[] {
      return [...files.values()].filter(
        (file) => file.mimeType !== "application/vnd.google-apps.folder",
      );
    },

    fetch: vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
      const url = new URL(String(input));
      const method = (init.method ?? "GET").toUpperCase();
      const headers = new Headers(init.headers);

      if (url.hostname === "oauth2.googleapis.com") {
        return new Response(null, { status: 200 });
      }

      if (url.hostname !== "www.googleapis.com") {
        throw new Error(`unexpected ${url.href}`);
      }

      if (!drive.tokens.has((headers.get("Authorization") ?? "").replace(/^Bearer /, ""))) {
        return driveError(401, "authError", "Invalid Credentials");
      }

      const path = url.pathname;
      const allDrives = url.searchParams.get("supportsAllDrives") === "true";
      // What this request may see: a shared drive's files only when it handles them
      const seen = (id: string | null | undefined): FakeDriveFile | undefined => {
        const file = id ? files.get(id) : undefined;

        return file && (!file.driveId || allDrives) ? file : undefined;
      };
      const one = path.match(/^\/drive\/v3\/files\/([^/]+)$/);
      const upload = path.match(/^\/upload\/drive\/v3\/files(?:\/([^/]+))?$/);

      if (path === "/drive/v3/about") {
        return json({ user: { emailAddress: "me@example.com", displayName: "Me" } });
      }

      if (path === "/drive/v3/files" && method === "GET") {
        const query = url.searchParams.get("q") ?? "";
        const mark = query.match(/key='(\w+)' and value='((?:\\.|[^'\\])*)'/);
        const value = mark?.[2].replace(/\\(.)/g, "$1");
        const sharedToo =
          allDrives &&
          url.searchParams.get("includeItemsFromAllDrives") === "true" &&
          url.searchParams.get("corpora") === "allDrives";

        return json({
          files: [...files.values()]
            .filter((file) => !file.driveId || sharedToo)
            .filter((file) => mark && !file.trashed && file.appProperties[mark[1]] === value)
            .map((file) => ({ id: file.id })),
        });
      }

      if (path === "/drive/v3/files" && method === "POST") {
        const metadata = JSON.parse(String(init.body)) as Partial<FakeDriveFile>;

        if (metadata.parents?.some((parent) => !seen(parent))) {
          return driveError(404, "notFound", "File not found.");
        }

        return json({
          id: drive.add({
            ...(metadata as FakeDriveFile),
            driveId: seen(metadata.parents?.[0])?.driveId,
          }).id,
        });
      }

      if (one) {
        const file = seen(one[1]);

        return file
          ? json({ id: file.id, trashed: file.trashed })
          : driveError(404, "notFound", `File not found: ${one[1]}.`);
      }

      if (upload && url.searchParams.has("upload_id")) {
        const session = sessions.get(url.searchParams.get("upload_id") ?? "");

        if (method !== "PUT" || !session) {
          throw new Error(`unexpected ${method} ${url.href}`);
        }

        if (drive.failUpload) {
          return drive.failUpload();
        }

        // jsdom's Blob isn't one Node's Response can read
        const body = init.body as Blob;
        const bytes = new Uint8Array(
          typeof body?.arrayBuffer === "function"
            ? await body.arrayBuffer()
            : await new Response(init.body as BodyInit).arrayBuffer(),
        );
        const content = new TextDecoder().decode(bytes);
        const metadata = session.metadata as Partial<FakeDriveFile>;
        const file = session.fileId
          ? Object.assign(files.get(session.fileId)!, {
              ...(metadata.name ? { name: metadata.name } : {}),
              content,
              bytes,
              uploadedAs: session.type,
            })
          : drive.add({
              ...(metadata as FakeDriveFile),
              driveId: files.get(metadata.parents?.[0] ?? "")?.driveId,
              mimeType: metadata.mimeType ?? session.type,
              content,
              bytes,
              uploadedAs: session.type,
            });

        return json({
          id: file.id,
          webViewLink: `https://docs.google.com/document/d/${file.id}/edit?usp=drivesdk`,
          trashed: file.trashed,
        });
      }

      if (upload && (method === "POST" || method === "PATCH")) {
        const fileId = upload[1] ?? null;
        const metadata = JSON.parse(String(init.body)) as Partial<FakeDriveFile>;

        if ((fileId && !seen(fileId)) || metadata.parents?.some((parent) => !seen(parent))) {
          return driveError(404, "notFound", "File not found.");
        }

        const id = String(next++);

        sessions.set(id, {
          fileId,
          metadata,
          type: headers.get("X-Upload-Content-Type") ?? "",
        });

        return new Response(null, {
          status: 200,
          headers: { Location: drive.uploadAddress(id) },
        });
      }

      throw new Error(`unexpected ${method} ${url.href}`);
    }),
  };

  return drive;
}

/*
 * identity.launchWebAuthFlow answering like Google: the token in the
 * redirect address's fragment, with the request's state.
 */
export function googleSignIn(redirect: string, token: () => string, scope = DRIVE_SCOPE) {
  return vi.fn(async ({ url }: { url: string }) => {
    const state = new URL(url).searchParams.get("state");

    return `${redirect}#access_token=${token()}&token_type=Bearer&expires_in=3599&scope=${encodeURIComponent(scope)}&state=${state}`;
  });
}
