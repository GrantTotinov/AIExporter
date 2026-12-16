/*
 * The chats picked for the automatic backup, when it keeps only those
 * (BackupConfig.chats "chosen" in auto-backup.ts): picked in the
 * popup, and known by the chat's address - which the site's list of
 * chats, read by the backup, has too. A module of its own so that the
 * popup doesn't load auto-backup.ts and its file builders.
 */
import { getChatSite, type ChatSite } from "./chat-sites.ts";

/* In chrome.storage.local, as the rest of the backup */
export const BACKUP_CONFIG_KEY = "autoBackup";
/* A chat's address -> its title */
export const BACKUP_CHOSEN_KEY = "autoBackupChosen";

/*
 * Host and path, without what changes between visits: Gemini's
 * account number (/u/1/), a query, a fragment, a trailing slash.
 */
export function chatAddress(url: string): string {
  try {
    const { host, pathname } = new URL(url);

    return `${host}${pathname.replace(/^\/u\/\d+(?=\/)/, "").replace(/\/+$/, "")}`;
  } catch {
    return "";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/* Whether the backup is on and keeps only the chosen chats */
export function backsUpChosenChats(storedConfig: unknown): boolean {
  return (
    isRecord(storedConfig) && storedConfig.enabled === true && storedConfig.chats === "chosen"
  );
}

export async function loadChosenChats(): Promise<Record<string, string>> {
  const value = (await chrome.storage.local.get([BACKUP_CHOSEN_KEY]))[BACKUP_CHOSEN_KEY];

  return isRecord(value) ? (value as Record<string, string>) : {};
}

export async function setChatChosen(url: string, title: string, chosen: boolean): Promise<void> {
  const chats = await loadChosenChats();
  const address = chatAddress(url);

  if (chosen) {
    chats[address] = title;
  } else {
    delete chats[address];
  }

  await chrome.storage.local.set({ [BACKUP_CHOSEN_KEY]: chats });
}

/*
 * Whether a chat from the site's list was chosen: by its address, or
 * by its id ending a chosen one - the same chat opened from a project
 * or a folder has a longer address.
 */
export function isChosenChat(
  conversation: { id: string; url: string },
  chosen: Record<string, unknown>,
): boolean {
  return (
    Object.hasOwn(chosen, chatAddress(conversation.url)) ||
    (conversation.id.length >= 8 &&
      Object.keys(chosen).some((address) => address.endsWith(`/${conversation.id}`)))
  );
}

/* Whether any chosen chat is on this site: none, and it isn't listed */
export function hasChosenChats(site: ChatSite, chosen: Record<string, unknown>): boolean {
  return Object.keys(chosen).some((address) => getChatSite(`https://${address}`) === site);
}
