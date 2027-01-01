/*
 * =========================================================
 * AI Exporter - kimi-conversation.ts
 * =========================================================
 *
 * Turns a Kimi (www.kimi.com or www.kimi.ai) conversation, as the web app's own
 * API returns it, into the messages content.ts hands to popup.ts.
 * The API is Connect RPC with JSON bodies:
 *
 *   POST /apiv2/kimi.gateway.chat.v1.ChatService/ListMessages
 *        { chatId, pageSize, pageToken }
 *   POST /apiv2/kimi.gateway.feed.v1.FeedService/ListFeeds
 *        { pageToken, pageSize, projectId: "", filterTypes: [1] }
 *
 * Both want the token the web app keeps in localStorage
 * ("access_token") as a Bearer header. The JSON is protobuf's: a
 * field that is empty is left out, so a page with no messages is
 * {}, without a "messages" list. A message has a role and
 * blocks: { text: { content } } for what it says and { think:
 * { content } } for the reasoning before it. A reply that searched
 * the web marks each citation in its text with a private-use
 * "cite..." token, which its references list
 * (matchedText) with the page it stands for.
 *
 * Field names follow the web app's API as open-source exporters
 * read it; everything is read defensively, since the API is
 * undocumented.
 *
 * Imported only by content.ts, so Rollup inlines it into
 * content.js - see the top of claude-conversation.ts.
 */
import { ReplySources, replyExtras } from "./reply-sources.ts";
import { messageMetadata, modelName, timeFromIso } from "./message-metadata.ts";
import {
  anyTime,
  idValue,
  isRecord,
  joinTexts,
  record,
  records,
  safeId,
  stringValue,
  textMessage,
  unexpectedFormat,
  type SiteConversationPage,
  type SiteMessage,
} from "./site-json.ts";

const SERVICE = "/apiv2/kimi.gateway";

export const KIMI_MESSAGES_PATH = `${SERVICE}.chat.v1.ChatService/ListMessages`;
export const KIMI_LIST_PATH = `${SERVICE}.feed.v1.FeedService/ListFeeds`;

/* Conversations live at /chat/{id} */
export function getKimiConversationId(pathname: string): string | null {
  const id = pathname.match(/^\/chat\/([A-Za-z0-9_-]{8,128})\/?$/)?.[1];

  return id && id !== "history" ? id : null;
}

/* The token as the web app stores it: plain, or as a JSON string */
export function readKimiToken(raw: string | null): string | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    return typeof parsed === "string" ? parsed.trim() || null : raw.trim() || null;
  } catch {
    return raw.trim() || null;
  }
}

/* What a JWT says about itself, or null for anything else */
function jwtClaims(token: string): Record<string, unknown> | null {
  const payload = /^[\w-]+\.([\w-]+)\.[\w-]+$/.exec(token)?.[1];

  if (!payload) {
    return null;
  }

  try {
    const claims: unknown = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));

    return isRecord(claims) ? claims : null;
  } catch {
    return null;
  }
}

function isExpired(claims: Record<string, unknown> | null, now: number): boolean {
  return typeof claims?.exp === "number" && claims.exp * 1000 <= now;
}

/*
 * The token for the API: "access_token", unless it's missing or has
 * expired and the web app keeps a valid one elsewhere - under another
 * name in localStorage, or in the "kimi-auth" cookie. A refresh token
 * isn't one: the API refuses it. An expired token is still better
 * than none, since this computer's clock may be the one that's wrong.
 */
export function pickKimiToken(
  entries: [key: string, value: string | null][],
  cookie: string,
  now: number,
): string | null {
  const main = readKimiToken(entries.find(([key]) => key === "access_token")?.[1] ?? null);

  if (main && !isExpired(jwtClaims(main), now)) {
    return main;
  }

  const others = entries
    .filter(([key]) => /kimi|token|auth/i.test(key) && !/refresh/i.test(key))
    .map(([, value]) => readKimiToken(value) ?? "");
  const valid = [...others, cookie].flatMap((token) => {
    const claims = jwtClaims(token);

    return claims && claims.typ !== "refresh" && !isExpired(claims, now)
      ? [{ token, access: claims.typ === "access", exp: Number(claims.exp) || 0 }]
      : [];
  });

  valid.sort((a, b) => Number(b.access) - Number(a.access) || b.exp - a.exp);

  return valid[0]?.token ?? main;
}

/* The headers the web app's own requests carry */
export function kimiHeaders(
  token: string,
  language: string,
  timeZone: string,
): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "connect-protocol-version": "1",
    "x-msh-platform": "web",
    "x-msh-version": "2.0.0",
    "x-language": language,
    "r-timezone": timeZone,
  };
}

export function kimiMessagesBody(chatId: string, pageToken: string): string {
  return JSON.stringify({ chatId, pageSize: 100, pageToken });
}

/* An error Kimi answered with in place of the messages, or null */
function kimiError(data: Record<string, unknown>): Error | null {
  const code = idValue(data.code);

  if (!code || code === "0" || /^ok$/i.test(code)) {
    return null;
  }

  if (code === "unauthenticated") {
    return new Error("Sign in to Kimi to export this conversation.");
  }

  // "too many" has the backup wait as long as after a 429 (see isRateLimited)
  return new Error(
    `Kimi API request failed: ${code.slice(0, 60)}${code === "resource_exhausted" ? " (too many requests)" : ""}`,
  );
}

/*
 * A page of messages, wrapped in "data" or not. One without a list
 * has no messages (see the top) - but only when it holds nothing
 * else: an answer of another shape is an error that names its
 * fields, never an empty chat.
 */
export function parseKimiMessagesPage(data: unknown): {
  messages: Record<string, unknown>[];
  nextPageToken: string;
} {
  if (!isRecord(data)) {
    throw unexpectedFormat("Kimi");
  }

  const page = data.messages === undefined && isRecord(data.data) ? data.data : data;

  if (!Array.isArray(page.messages)) {
    const error = kimiError(data) ?? kimiError(page);

    if (error) {
      throw error;
    }

    const fields = Object.keys(page).filter(
      (key) => key !== "nextPageToken" && (key !== "messages" || page.messages !== null),
    );

    if (fields.length > 0) {
      throw new Error(
        `${unexpectedFormat("Kimi").message} Fields: ${fields.slice(0, 10).join(", ").slice(0, 120)}`,
      );
    }
  }

  return {
    messages: records(page.messages),
    nextPageToken: stringValue(page.nextPageToken),
  };
}

/*
 * Kimi's times have microseconds ("2026-08-01T15:48:56.072365Z"),
 * and a question and its answer can be microseconds apart: sorted
 * by milliseconds alone, an answer could land before its question.
 */
function sortKey(value: unknown): number {
  const match = /^(.*T\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:?\d{2})?$/.exec(
    stringValue(value),
  );

  if (!match) {
    return 0;
  }

  const base = Date.parse(`${match[1]}${match[3] ?? "Z"}`);

  return Number.isFinite(base) ? base + Number(`0.${match[2] ?? "0"}`) * 1000 : 0;
}

function blockText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (!isRecord(value)) {
    return "";
  }

  if (typeof value.content === "string") {
    return value.content;
  }

  return Array.isArray(value.content) ? value.content.map(blockText).join("") : "";
}

function blocksOf(message: Record<string, unknown>, kind: "text" | "think"): string {
  return joinTexts(records(message.blocks).map((block) => blockText(block[kind])));
}

/* The page a citation stands for, as references list it */
function citedPage(reference: Record<string, unknown>): { title: string; url: string } {
  const item = record(records(reference.items)[0]);
  const base = record(
    record(item.search).base ?? record(item.searchResult).base ?? item.base,
  );

  return { title: stringValue(base.title), url: stringValue(base.url) };
}

const CITATION = /cite[\s\S]*?/g;

function replaceCitations(
  text: string,
  references: Record<string, unknown>[],
  sources: ReplySources,
): string {
  const byMarker = new Map(
    references.map((reference) => [stringValue(reference.matchedText), reference]),
  );

  return text.replace(CITATION, (marker) => {
    const reference = byMarker.get(marker);

    if (!reference) {
      return "";
    }

    const page = citedPage(reference);

    return sources.note([sources.add(page.url, page.title)]);
  });
}

export function convertKimiMessages(
  rawMessages: Record<string, unknown>[],
  model?: unknown,
): SiteMessage[] {
  const seen = new Set<string>();
  const ordered = rawMessages
    .filter((message) => {
      const id = idValue(message.id);

      if (!id || seen.has(id)) {
        return false;
      }

      seen.add(id);

      return true;
    })
    .sort((a, b) => sortKey(a.createTime) - sortKey(b.createTime));

  return ordered.flatMap((message) => {
    const role = stringValue(message.role).toLowerCase();

    if (role !== "user" && role !== "assistant") {
      return [];
    }

    const metadata = messageMetadata(
      timeFromIso(message.createTime) ?? anyTime(message.createTime) ?? undefined,
      role === "assistant" ? modelName(model) : undefined,
    );

    if (role === "user") {
      return textMessage(idValue(message.id), "user", blocksOf(message, "text"), metadata) ?? [];
    }

    const sources = new ReplySources();
    const text = replaceCitations(
      blocksOf(message, "text"),
      records(message.references),
      sources,
    );

    return (
      textMessage(idValue(message.id), "assistant", text, {
        ...replyExtras(blocksOf(message, "think"), sources),
        ...metadata,
      }) ?? []
    );
  });
}

/* The chat's model, as GetChat or a message names it */
export function kimiModel(chat: unknown): string | undefined {
  const value = record(record(chat).lastRequest).scenario;

  return modelName(typeof value === "string" ? value.replace(/^SCENARIO_/, "") : value);
}

/*
 * ---------------------------------------------------------
 * CONVERSATION LIST
 * ---------------------------------------------------------
 */
export function kimiListBody(pageToken: string | null): string {
  return JSON.stringify({
    pageToken: pageToken ?? "",
    pageSize: 50,
    projectId: "",
    filterTypes: [1],
    includePinned: false,
  });
}

export function parseKimiConversationList(data: unknown): SiteConversationPage {
  if (!isRecord(data)) {
    throw new Error("Kimi returned an unexpected chat list format.");
  }

  const items = records(data.items);
  const conversations = items.flatMap((item) => {
    const chat = record(item.chat ?? record(item.item).value);
    const id = safeId(chat.id);

    return id
      ? [
          {
            id,
            title: stringValue(chat.name).trim(),
            createdAt: anyTime(chat.createTime),
            updatedAt: anyTime(chat.updateTime) ?? anyTime(chat.createTime),
          },
        ]
      : [];
  });
  const next = stringValue(data.nextPageToken);

  return { conversations, nextCursor: next && items.length > 0 ? next : null };
}
