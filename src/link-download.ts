/*
 * =========================================================
 * AI Exporter - link-download.ts
 * =========================================================
 *
 * Chrome only keeps the name handed to chrome.downloads.download()
 * while no other extension listens to
 * chrome.downloads.onDeterminingFilename. A download manager such
 * as Free Download Manager listens and, for a blob: URL, answers
 * without a name - and an answer without a name still replaces
 * ours, so the export came out named after its blob: URL
 * ("db041ac3-4930-4f1b-91f6-8a6bea698998.md" instead of
 * "claude-export-trip-ideas-2026-10-04.md").
 *
 * - No "Save as" window asked for: the file is saved from an
 *   <a download> link. The name is then the download's own, like
 *   any page download's, and no extension's answer replaces it.
 * - "Ask where to save" on: only chrome.downloads.download() opens
 *   the "Save as" window, so it's still used, and AI Exporter hands
 *   Chrome the name again from an onDeterminingFilename listener of
 *   its own, there only while its download is being named. Between
 *   two extensions' answers Chrome takes the one from the extension
 *   installed or updated last, so this holds when that's AI
 *   Exporter; otherwise the window shows the blob: name, as before.
 *
 * Firefox has no onDeterminingFilename, so none of this applies.
 */

/* A link download that hasn't started by then isn't going to */
const LINK_DOWNLOAD_WAIT_MS = 5000;

/* True where another extension can replace a download's name */
export function downloadNamesCanBeTaken(): boolean {
  return chrome.downloads.onDeterminingFilename !== undefined;
}

/* offscreen.ts has its own copy - a classic script can't import this */
export function clickDownloadLink(url: string, filename: string): void {
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

/*
 * Starts the download of url with start() and resolves with its
 * id, found by its URL as the browser creates it. If start()
 * fails, or nothing starts in time, fallback() saves it instead.
 */
export function downloadByLink(
  url: string,
  start: () => Promise<void>,
  fallback: () => Promise<number>,
): Promise<number> {
  let stopWaiting = (): void => undefined;
  const started = new Promise<number>((resolve, reject) => {
    const onCreated = (item: chrome.downloads.DownloadItem): void => {
      if (item.url === url || item.finalUrl === url) {
        resolve(item.id);
      }
    };
    const timer = setTimeout(
      () => reject(new Error("The download didn't start.")),
      LINK_DOWNLOAD_WAIT_MS,
    );

    stopWaiting = () => {
      clearTimeout(timer);
      chrome.downloads.onCreated.removeListener(onCreated);
    };
    chrome.downloads.onCreated.addListener(onCreated);
    start().catch(reject);
  });

  return started.finally(stopWaiting).catch(() => fallback());
}

/*
 * Names still to hand Chrome, by blob: URL. One listener for all
 * of them: Chrome allows a page or worker only one.
 */
const pendingNames = new Map<string, string>();

/*
 * Every other download Chrome asks about while this listens gets
 * an empty answer, which can drop a name another extension gave
 * it - so the listener goes as soon as nothing is left to name.
 */
function nameOwnDownload(
  item: chrome.downloads.DownloadItem,
  suggest: (suggestion?: chrome.downloads.FilenameSuggestion) => void,
): void {
  const filename = pendingNames.get(item.url);

  if (filename === undefined) {
    suggest();

    return;
  }

  suggest({ filename });
  /*
   * Removing the listener before Chrome has taken the answer
   * drops it. Chrome answers calls in order, so once a call made
   * after suggest() is answered, so is suggest().
   */
  void chrome.downloads
    .search({ id: item.id })
    .finally(() => forgetName(item.url));
}

function forgetName(url: string): void {
  pendingNames.delete(url);

  if (pendingNames.size === 0) {
    chrome.downloads.onDeterminingFilename.removeListener(nameOwnDownload);
  }
}

/* chrome.downloads.download(), with the name handed to Chrome again */
export async function downloadNamed(
  url: string,
  filename: string,
  saveAs: boolean,
): Promise<number> {
  if (!downloadNamesCanBeTaken()) {
    return chrome.downloads.download({ url, filename, saveAs });
  }

  pendingNames.set(url, filename);

  if (!chrome.downloads.onDeterminingFilename.hasListener(nameOwnDownload)) {
    chrome.downloads.onDeterminingFilename.addListener(nameOwnDownload);
  }

  try {
    return await chrome.downloads.download({ url, filename, saveAs });
  } catch (error) {
    forgetName(url);
    throw error;
  }
}

/* A download from bulk.html or archive.html, which click the link themselves */
export function downloadFromPage(
  url: string,
  filename: string,
  saveAs: boolean,
): Promise<number> {
  const download = (): Promise<number> => downloadNamed(url, filename, saveAs);

  return !saveAs && downloadNamesCanBeTaken()
    ? downloadByLink(url, async () => clickDownloadLink(url, filename), download)
    : download();
}
