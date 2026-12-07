/*
 * =========================================================
 * AI Exporter - collection.ts
 * =========================================================
 *
 * The collection: chats - or the messages picked from them - from
 * any of the sites, gathered to be saved as one PDF, Word or
 * Markdown file. The same question asked of ChatGPT, Claude,
 * Gemini and Perplexity, say, side by side in one document: a
 * table of contents, then a section per chat with its site, title,
 * address and the day it was added (see Message.chat).
 *
 * Kept in IndexedDB in the extension's own storage, which holds a
 * chat's pictures too without asking for more room (the
 * unlimitedStorage permission chrome.storage.local would need).
 */
import type { ExportImageFile, Message } from "./export-builders.ts";

export interface CollectionItem {
  id: string;
  /* Its place in the collection, lowest first */
  position: number;
  /* The chat's title, as its tab showed it */
  title: string;
  url: string | undefined;
  addedAt: number;
  messages: Message[];
  images: ExportImageFile[];
}

const DB_NAME = "ai-exporter";
const STORE = "collection";

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let database: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });

  return database;
}

async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return (await openDatabase()).transaction(STORE, mode).objectStore(STORE);
}

export async function listCollection(): Promise<CollectionItem[]> {
  const items = await done<CollectionItem[]>(
    (await store("readonly")).getAll(),
  );

  return items.sort((a, b) => a.position - b.position);
}

/* Adds a chat at the end; answers how many the collection holds now */
export async function addToCollection(
  item: Omit<CollectionItem, "id" | "position">,
): Promise<number> {
  const items = await listCollection();
  const position = (items[items.length - 1]?.position ?? 0) + 1;

  await done(
    (await store("readwrite")).put({
      ...item,
      id: crypto.randomUUID(),
      position,
    }),
  );

  return items.length + 1;
}

export async function removeFromCollection(id: string): Promise<void> {
  await done((await store("readwrite")).delete(id));
}

export async function clearCollection(): Promise<void> {
  await done((await store("readwrite")).clear());
}

/* Swaps a chat with the one before (-1) or after (1) it */
export async function moveInCollection(
  id: string,
  step: -1 | 1,
): Promise<void> {
  const items = await listCollection();
  const index = items.findIndex((item) => item.id === id);
  const other = items[index + step];

  if (index < 0 || !other) {
    return;
  }

  // Both in one transaction, asked for before either answers
  const objects = await store("readwrite");

  await Promise.all([
    done(objects.put({ ...items[index], position: other.position })),
    done(objects.put({ ...other, position: items[index].position })),
  ]);
}

/*
 * The collection as one conversation the exporters take: every
 * message knows its chat (see Message.chat), and each chat's
 * pictures are renamed "images/2-image-001.png" so two chats'
 * "image-001.png" can't stand in for each other.
 */
export function collectionDocument(items: CollectionItem[]): {
  messages: Message[];
  images: ExportImageFile[];
} {
  const messages: Message[] = [];
  const images: ExportImageFile[] = [];

  items.forEach((item, itemIndex) => {
    const rename = (path: string) =>
      path.replace(/^(images|attachments)\//, `$1/${itemIndex + 1}-`);
    const chat = { title: item.title, url: item.url, addedAt: item.addedAt };

    for (const message of item.messages) {
      let content = message.content;

      for (const path of [
        ...(message.imagePaths ?? []),
        ...(message.attachmentPaths ?? []),
      ]) {
        content = content.split(`](${path})`).join(`](${rename(path)})`);
      }

      messages.push({
        ...message,
        id: `${itemIndex + 1}-${message.id}`,
        order: messages.length,
        content,
        ...(message.imagePaths
          ? { imagePaths: message.imagePaths.map(rename) }
          : {}),
        ...(message.attachmentPaths
          ? { attachmentPaths: message.attachmentPaths.map(rename) }
          : {}),
        chat,
      });
    }

    images.push(
      ...item.images.map((image) => ({ ...image, path: rename(image.path) })),
    );
  });

  return { messages, images };
}
