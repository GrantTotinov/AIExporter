import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DRIVE_SCOPE, fakeDrive, googleSignIn } from "./fake-drive";

type CloudDestinations = typeof import("../src/cloud-destinations");

const CHROME_REDIRECT = "https://abcdefghijklmnop.chromiumapp.org/";
const FIREFOX_REDIRECT = "https://0123456789abcdef.extensions.allizom.org/";
const HOUR = 60 * 60 * 1000;

let cloud: CloudDestinations;
let drive: ReturnType<typeof fakeDrive>;
let stored: Record<string, unknown>;
let redirect: string;
let nextToken: string;
let launch: ReturnType<typeof googleSignIn>;

function html(text: string): Blob {
  return new Blob([`<h1>${text}</h1>`], { type: "text/html" });
}

/* Signed in as me@example.com with a token good for another hour */
function signedIn(token = "tok1", expiresAt = Date.now() + HOUR): void {
  stored.googleDrive = { token, expiresAt, account: "me@example.com" };
}

beforeEach(async () => {
  stored = {};
  redirect = CHROME_REDIRECT;
  nextToken = "tok1";
  drive = fakeDrive();
  launch = googleSignIn(CHROME_REDIRECT, () => nextToken);
  vi.stubGlobal("fetch", drive.fetch);
  vi.stubGlobal("chrome", {
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          structuredClone(
            Object.fromEntries(
              [keys].flat().filter((key) => key in stored).map((key) => [key, stored[key]]),
            ),
          ),
        set: async (values: Record<string, unknown>) =>
          Object.assign(stored, structuredClone(values)),
        remove: async (keys: string | string[]) =>
          [keys].flat().forEach((key) => delete stored[key]),
      },
    },
    permissions: { contains: async () => true },
    identity: {
      getRedirectURL: () => redirect,
      launchWebAuthFlow: (details: { url: string }) => launch(details),
    },
  });

  // A fresh module: it remembers the folders it checked
  vi.resetModules();
  cloud = await import("../src/cloud-destinations");
  cloud.GOOGLE_OAUTH.clientId = "client-1.apps.googleusercontent.com";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Google Drive: signing in", () => {
  it("signs in with launchWebAuthFlow, asking for drive.file only, and keeps the account", async () => {
    await expect(cloud.googleDrive.connect()).resolves.toBe("me@example.com");

    const [{ url, interactive }] = launch.mock.calls[0] as unknown as [
      { url: string; interactive: boolean },
    ];
    const request = new URL(url);

    expect(interactive).toBe(true);
    expect(request.origin + request.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(request.searchParams)).toMatchObject({
      client_id: "client-1.apps.googleusercontent.com",
      redirect_uri: CHROME_REDIRECT,
      response_type: "token",
      scope: DRIVE_SCOPE,
      prompt: "select_account",
    });
    expect(stored.googleDrive).toMatchObject({ token: "tok1", account: "me@example.com" });
    await expect(cloud.googleDrive.account()).resolves.toBe("me@example.com");
  });

  it("turns down an answer to another request, and a token without Drive", async () => {
    launch.mockResolvedValueOnce(`${CHROME_REDIRECT}#access_token=tok1&state=forged`);

    await expect(cloud.googleDrive.connect()).rejects.toThrow(/closed before it finished/);
    expect(stored.googleDrive).toBeUndefined();

    launch = googleSignIn(CHROME_REDIRECT, () => "tok1", "openid");

    await expect(cloud.googleDrive.connect()).rejects.toThrow(/tick the Google Drive box/);
    expect(stored.googleDrive).toBeUndefined();
  });

  it("says when the browser hasn't allowed sign-in, or no OAuth client is set", async () => {
    cloud.GOOGLE_OAUTH.clientId = "";
    await expect(cloud.googleDrive.connect()).rejects.toThrow(/can't be used in this version/);

    cloud.GOOGLE_OAUTH.clientId = "client-1";
    vi.stubGlobal("chrome", { ...chrome, identity: undefined });
    await expect(cloud.googleDrive.connect()).rejects.toThrow(/isn't allowed to reach Google Drive/);
  });

  it("renews a token that ran out without a window, for the same account", async () => {
    signedIn("old", Date.now() - 1000);
    nextToken = "tok1";

    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") });

    const [details] = launch.mock.calls[0] as unknown as [Record<string, unknown>];
    const request = new URL(String(details.url)).searchParams;

    expect(details).toMatchObject({
      interactive: false,
      abortOnLoadForNonInteractive: false,
      timeoutMsForNonInteractive: 15_000,
    });
    expect(request.get("prompt")).toBe("none");
    expect(request.get("login_hint")).toBe("me@example.com");
    expect(stored.googleDrive).toMatchObject({ token: "tok1", account: "me@example.com" });
  });

  it("leaves Chrome's options out of Firefox's silent sign-in", async () => {
    redirect = FIREFOX_REDIRECT;
    launch = googleSignIn(FIREFOX_REDIRECT, () => "tok1");
    signedIn("old", Date.now() - 1000);

    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") });

    expect(launch.mock.calls[0][0]).toEqual({ url: expect.any(String), interactive: false });
  });

  it("renews a token Google turns down, once, then asks the person to sign in again", async () => {
    signedIn("revoked");
    nextToken = "tok1";

    await expect(
      cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") }),
    ).resolves.toMatchObject({ id: expect.any(String) });
    expect(launch).toHaveBeenCalledTimes(1);

    // Google wants the person: the silent sign-in fails
    signedIn("revoked");
    launch.mockRejectedValue(new Error("User interaction required."));

    const failed = cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "b.md", blob: html("b") });

    await expect(failed).rejects.toBeInstanceOf(cloud.DriveSignInError);
    await expect(failed).rejects.toThrow("Google Drive needs you to sign in again.");
  });

  it("disconnects, and asks Google to forget the token", async () => {
    signedIn();
    stored.googleDriveCopies = true;

    await cloud.googleDrive.disconnect();

    expect(stored.googleDrive).toBeUndefined();
    expect(stored.googleDriveCopies).toBeUndefined();
    await expect(cloud.googleDrive.account()).resolves.toBeNull();
    expect(drive.fetch).toHaveBeenCalledWith(
      "https://oauth2.googleapis.com/revoke?token=tok1",
      expect.objectContaining({ method: "POST", mode: "no-cors" }),
    );
  });
});

describe("Google Drive: saving", () => {
  beforeEach(() => {
    signedIn();
  });

  it("makes a Google Doc in AI Exporter/<site>, making each folder once", async () => {
    const first = await cloud.saveToGoogleDrive({
      folder: ["AI Exporter", "ChatGPT"],
      name: "Trip ideas",
      blob: new Blob(["docx"], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
      convert: true,
    });

    await cloud.saveToGoogleDrive({
      folder: ["AI Exporter", "ChatGPT"],
      name: "Another chat",
      blob: html("b"),
      convert: true,
    });

    const [root, site] = drive.folders();
    const [doc] = drive.documents();

    expect(drive.folders()).toHaveLength(2);
    expect(root).toMatchObject({
      name: "AI Exporter",
      parents: [],
      appProperties: { aiExporterFolder: "AI Exporter" },
    });
    expect(site).toMatchObject({
      name: "ChatGPT",
      parents: [root.id],
      appProperties: { aiExporterFolder: "AI Exporter/ChatGPT" },
    });
    expect(doc).toMatchObject({
      name: "Trip ideas",
      mimeType: "application/vnd.google-apps.document",
      parents: [site.id],
      uploadedAs: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(first.webViewLink).toBe(`https://docs.google.com/document/d/${doc.id}/edit?usp=drivesdk`);
    expect(stored.googleDriveFolders).toEqual({
      "AI Exporter": root.id,
      "AI Exporter/ChatGPT": site.id,
    });
  });

  it("keeps a file as it is when not converting", async () => {
    await cloud.saveToGoogleDrive({
      folder: ["AI Exporter"],
      name: "chat.pdf",
      blob: new Blob(["%PDF"], { type: "application/pdf" }),
    });

    expect(drive.documents()[0]).toMatchObject({
      name: "chat.pdf",
      mimeType: "application/pdf",
      content: "%PDF",
    });
  });

  it("finds its folder by its mark after a rename, or from another computer", async () => {
    const root = drive.add({
      name: "Renamed by me",
      mimeType: "application/vnd.google-apps.folder",
      appProperties: { aiExporterFolder: "AI Exporter" },
    });

    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") });

    expect(drive.folders()).toHaveLength(1);
    expect(drive.documents()[0].parents).toEqual([root.id]);
  });

  it("makes a folder again when it was deleted or put in the trash", async () => {
    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") });

    const [first] = drive.folders();

    drive.files.delete(first.id);

    // Gone while this page was open: the upload into it fails first
    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "b.md", blob: html("b") });

    const [second] = drive.folders();

    expect(second.id).not.toBe(first.id);
    expect(drive.documents().find((file) => file.name === "b.md")?.parents).toEqual([second.id]);

    // In the trash, found when the folder is checked again
    second.trashed = true;
    vi.resetModules();
    cloud = await import("../src/cloud-destinations");
    cloud.GOOGLE_OAUTH.clientId = "client-1";

    await cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "c.md", blob: html("c") });

    const third = drive.folders().find((folder) => !folder.trashed)!;

    expect(third.id).not.toBe(second.id);
    expect(drive.documents().find((file) => file.name === "c.md")?.parents).toEqual([third.id]);
  });

  it("sends the file nowhere but Drive's own upload address", async () => {
    drive.uploadAddress = () => "https://evil.example.com/upload";

    await expect(
      cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") }),
    ).rejects.toThrow(/Google Drive/);
    expect(drive.fetch.mock.calls.some(([url]) => String(url).includes("evil"))).toBe(false);
  });

  it("says when the Drive is full, busy or out of reach", async () => {
    const save = () =>
      cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") });

    drive.failUpload = () =>
      new Response(
        JSON.stringify({
          error: { code: 403, message: "quota", errors: [{ reason: "storageQuotaExceeded" }] },
        }),
        { status: 403 },
      );
    await expect(save()).rejects.toThrow("Your Google Drive is full.");

    drive.failUpload = () =>
      new Response(
        JSON.stringify({
          error: { code: 403, message: "slow", errors: [{ reason: "userRateLimitExceeded" }] },
        }),
        { status: 403 },
      );
    await expect(save()).rejects.toThrow(/busy/);

    drive.fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(save()).rejects.toThrow(/Couldn't reach Google Drive/);
  });

  it("says Drive isn't connected when it isn't", async () => {
    delete stored.googleDrive;

    await expect(
      cloud.saveToGoogleDrive({ folder: ["AI Exporter"], name: "a.md", blob: html("a") }),
    ).rejects.toThrow(/isn't connected/);
    expect(drive.fetch).not.toHaveBeenCalled();
  });
});

describe("Google Drive: the automatic backup's Docs", () => {
  const FOLDER = ["AI Exporter backup", "ChatGPT"];

  beforeEach(() => {
    signedIn();
  });

  it("updates the same Doc when the chat changes, instead of making another", async () => {
    const first = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "2026-10-01 Trip ideas",
      html: html("first"),
    });
    const second = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "2026-10-01 Trip ideas, renamed",
      html: html("second"),
    });

    expect(second.id).toBe(first.id);
    expect(drive.documents()).toHaveLength(1);
    expect(drive.documents()[0]).toMatchObject({
      name: "2026-10-01 Trip ideas, renamed",
      mimeType: "application/vnd.google-apps.document",
      appProperties: { aiExporterChat: "chatgpt:c1" },
      content: "<h1>second</h1>",
      uploadedAs: "text/html",
    });
    expect(stored.googleDriveBackupFiles).toEqual({ "chatgpt:c1": first.id });

    const update = drive.fetch.mock.calls.find(
      ([, init]) => (init as RequestInit)?.method === "PATCH",
    );

    expect(String(update?.[0])).toContain(`/upload/drive/v3/files/${first.id}?uploadType=resumable`);
  });

  it("makes a Doc deleted in Drive again, and remembers the new one", async () => {
    const first = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("first"),
    });

    drive.files.delete(first.id);

    const second = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("second"),
    });

    expect(second.id).not.toBe(first.id);
    expect(drive.documents()).toHaveLength(1);
    expect(stored.googleDriveBackupFiles).toEqual({ "chatgpt:c1": second.id });
  });

  it("makes a Doc put in the trash again", async () => {
    const first = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("first"),
    });

    drive.files.get(first.id)!.trashed = true;

    const second = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("second"),
    });

    expect(second.id).not.toBe(first.id);
    expect(drive.documents().filter((file) => !file.trashed)).toHaveLength(1);
    expect(stored.googleDriveBackupFiles).toEqual({ "chatgpt:c1": second.id });
  });

  it("finds a chat's Doc by its mark when the map was lost (reinstall, another computer)", async () => {
    const first = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("first"),
    });

    delete stored.googleDriveBackupFiles;

    const second = await cloud.backupToGoogleDrive({
      folder: FOLDER,
      key: "chatgpt:c1",
      name: "Trip",
      html: html("second"),
    });

    expect(second.id).toBe(first.id);
    expect(drive.documents()).toHaveLength(1);
  });

  it("keeps each chat in its own Doc", async () => {
    await cloud.backupToGoogleDrive({ folder: FOLDER, key: "chatgpt:c1", name: "A", html: html("a") });
    await cloud.backupToGoogleDrive({ folder: FOLDER, key: "chatgpt:c2", name: "B", html: html("b") });

    expect(drive.documents().map((file) => file.name)).toEqual(["A", "B"]);
    expect(Object.keys(stored.googleDriveBackupFiles as object)).toEqual([
      "chatgpt:c1",
      "chatgpt:c2",
    ]);
  });
});

describe("Google Drive: a copy of every download", () => {
  const FILE = { name: "chat.pdf", mimeType: "application/pdf", bytes: new Uint8Array([37, 80]) };

  it("copies downloads only once the person turns it on", async () => {
    signedIn();

    await expect(cloud.uploadToCloudDestinations(FILE)).resolves.toEqual([]);
    expect(drive.fetch).not.toHaveBeenCalled();

    await cloud.googleDrive.setCopiesDownloads(true);
    await expect(cloud.uploadToCloudDestinations(FILE)).resolves.toEqual([]);

    expect(drive.documents()[0]).toMatchObject({
      name: "chat.pdf",
      mimeType: "application/pdf",
      parents: [drive.folders()[0].id],
    });
    expect(drive.folders()[0].name).toBe("AI Exporter");
  });

  it("reports a sign-in that ran out, without stopping the download", async () => {
    signedIn("revoked", Date.now() - 1000);
    stored.googleDriveCopies = true;
    launch.mockRejectedValue(new Error("User interaction required."));

    await expect(cloud.uploadToCloudDestinations(FILE)).resolves.toEqual([
      "Google Drive needs you to sign in again.",
    ]);
  });
});

describe("Google Drive: shared drives", () => {
  beforeEach(() => {
    signedIn();
  });

  async function freshPage(): Promise<void> {
    vi.resetModules();
    cloud = await import("../src/cloud-destinations");
    cloud.GOOGLE_OAUTH.clientId = "client-1";
  }

  it("goes on saving into its folder after a company moves it into a shared drive", async () => {
    await cloud.saveToGoogleDrive({ folder: ["AI Exporter", "ChatGPT"], name: "a", blob: html("a") });

    const [, site] = drive.folders();

    for (const file of drive.files.values()) {
      file.driveId = "team-drive";
    }

    await freshPage();
    await cloud.saveToGoogleDrive({ folder: ["AI Exporter", "ChatGPT"], name: "b", blob: html("b") });

    expect(drive.folders()).toHaveLength(2);
    expect(drive.documents().find((file) => file.name === "b")).toMatchObject({
      parents: [site.id],
      driveId: "team-drive",
    });
  });

  it("finds a chat's Doc in a shared drive by its mark", async () => {
    const first = await cloud.backupToGoogleDrive({
      folder: ["AI Exporter backup", "ChatGPT"],
      key: "chatgpt:c1",
      name: "Trip",
      html: html("first"),
    });

    for (const file of drive.files.values()) {
      file.driveId = "team-drive";
    }

    delete stored.googleDriveBackupFiles;
    delete stored.googleDriveFolders;
    await freshPage();

    const second = await cloud.backupToGoogleDrive({
      folder: ["AI Exporter backup", "ChatGPT"],
      key: "chatgpt:c1",
      name: "Trip",
      html: html("second"),
    });

    expect(second.id).toBe(first.id);
    expect(drive.documents()).toHaveLength(1);
    expect(drive.documents()[0].content).toBe("<h1>second</h1>");
  });

  it("says it handles shared drives in every request to Drive", async () => {
    await cloud.backupToGoogleDrive({
      folder: ["AI Exporter backup", "ChatGPT"],
      key: "chatgpt:c1",
      name: "Trip",
      html: html("first"),
    });

    const driveRequests = drive.fetch.mock.calls
      .map(([url]) => new URL(String(url)))
      .filter((url) => !url.searchParams.has("upload_id"));

    expect(driveRequests.length).toBeGreaterThan(3);

    for (const url of driveRequests) {
      expect(url.searchParams.get("supportsAllDrives"), url.href).toBe("true");
    }
  });
});

describe("Google Drive: the popup's Docs", () => {
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const docx = (text: string) => new Blob([text], { type: DOCX });

  beforeEach(() => {
    signedIn();
  });

  it("updates the same Doc when the chat is saved again, apart from the backup's", async () => {
    const save = (text: string) =>
      cloud.keepInGoogleDrive({
        kind: "popup",
        folder: ["AI Exporter", "ChatGPT"],
        key: "chatgpt.com/c/c1",
        name: "Trip ideas",
        blob: docx(text),
        convert: true,
      });
    const first = await save("one");
    const second = await save("two");

    expect(first.updated).toBe(false);
    expect(second).toMatchObject({ id: first.id, updated: true });
    expect(drive.documents()).toHaveLength(1);
    expect(drive.documents()[0]).toMatchObject({
      mimeType: "application/vnd.google-apps.document",
      content: "two",
      appProperties: { aiExporterDoc: "chatgpt.com/c/c1" },
    });
    expect(stored.googleDriveSavedFiles).toEqual({ "chatgpt.com/c/c1": first.id });

    // The automatic backup keeps a Doc of its own
    await cloud.backupToGoogleDrive({
      folder: ["AI Exporter backup", "ChatGPT"],
      key: "chatgpt.com/c/c1",
      name: "Trip ideas",
      html: html("backup"),
    });

    expect(drive.documents()).toHaveLength(2);
  });

  it("marks a chat with a long address by its hash, within Drive's limit", async () => {
    const key = `www.perplexity.ai/search/${"a".repeat(300)}`;
    const save = () =>
      cloud.keepInGoogleDrive({
        kind: "popup",
        folder: ["AI Exporter", "Perplexity"],
        key,
        name: "Long",
        blob: docx("x"),
        convert: true,
      });
    const first = await save();
    const [[property, value]] = Object.entries(drive.documents()[0].appProperties);

    expect(new TextEncoder().encode(property + value).length).toBeLessThanOrEqual(124);
    expect(value).toMatch(/^sha256:[0-9a-f]{64}$/);

    delete stored.googleDriveSavedFiles;

    expect((await save()).id).toBe(first.id);
    expect(drive.documents()).toHaveLength(1);
  });
});
