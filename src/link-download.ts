/*
 * =========================================================
 * AI Exporter - link-download.ts
 * =========================================================
 *
 * The name handed to chrome.downloads.download() only holds while
 * no other extension answers chrome.downloads.onDeterminingFilename.
 * A download manager such as Free Download Manager answers every
 * download - with an empty name for blob: URLs - and the export
 * then comes out named after its blob: URL
 * ("db041ac3-4930-4f1b-91f6-8a6bea698998.md" instead of
 * "claude-export-trip-ideas-2026-10-04.md"). Naming the file from
 * an onDeterminingFilename listener of our own only fights that
 * extension over it (the browser flags the other extension for
 * it), and a listener added just for one export isn't listened to.
 *
 * A download started from an <a download> link carries its name
 * itself, the way any page download does, so no extension has to
 * name it. The cost: whether a "Save as" window opens is then the
 * browser's own "Ask where to save each file" setting, not
 * askWhereToSave. Firefox has no onDeterminingFilename, so there
 * chrome.downloads.download() and askWhereToSave stay as they were.
 */

/* A link download that hasn't started by then isn't going to */
const LINK_DOWNLOAD_WAIT_MS = 5000;

/* True where another extension can take a download's name away */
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

/* A download from bulk.html or archive.html, which click the link themselves */
export function downloadFromPage(
  url: string,
  filename: string,
  saveAs: boolean,
): Promise<number> {
  const download = (): Promise<number> =>
    chrome.downloads.download({ url, filename, saveAs });

  return downloadNamesCanBeTaken()
    ? downloadByLink(url, async () => clickDownloadLink(url, filename), download)
    : download();
}
