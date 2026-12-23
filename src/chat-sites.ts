/*
 * ---------------------------------------------------------
 * SUPPORTED CHAT SITES
 * ---------------------------------------------------------
 *
 * The sites AI Exporter exports conversations from. All of them
 * are listed under content_scripts in both manifests, so their
 * pages always have content.js, with no access to grant first.
 *
 * A site added there is a new permission: Chrome turns the
 * extension off for every person who has it until they agree to
 * it again - most never find out why - and Firefox holds the
 * update back. New sites are best added together, in one release.
 *
 * Google Search's AI Mode and Gemini Enterprise are the exception
 * (ON_DEMAND_SITES below): content.js is put into their tab only
 * when the person opens AI Exporter there, which the "activeTab"
 * permission allows without asking for anything new.
 *
 * content.ts picks the matching loader by hostname. popup.ts uses
 * these helpers to check that the active tab is one of them and
 * to name exported files after it.
 *
 * Not imported by content.ts: a module content.js shared with
 * the popup/options/background bundles would be split into a
 * separate chunk that content.js would have to `import`, which
 * a classic content script can't do (see the top of
 * content.ts).
 */
export type ChatSite =
  | "chatgpt"
  | "claude"
  | "gemini"
  | "deepseek"
  | "grok"
  | "perplexity"
  | "copilot"
  | "mistral"
  | "meta"
  | "kimi"
  | "doubao"
  | "qwen"
  | "qianwen"
  | "yuanbao"
  | "zai"
  | "aimode"
  | "geminienterprise";

export const CHAT_SITES: readonly ChatSite[] = [
  "chatgpt",
  "claude",
  "gemini",
  "deepseek",
  "grok",
  "perplexity",
  "copilot",
  "mistral",
  "meta",
  "kimi",
  "doubao",
  "qwen",
  "qianwen",
  "yuanbao",
  "zai",
  "aimode",
  "geminienterprise",
];

/* The addresses each site's pages live at; the first is its own. */
export const CHAT_SITE_ORIGINS: Record<ChatSite, readonly string[]> = {
  chatgpt: ["https://chatgpt.com"],
  claude: ["https://claude.ai"],
  gemini: ["https://gemini.google.com"],
  deepseek: ["https://chat.deepseek.com"],
  grok: ["https://grok.com"],
  perplexity: ["https://www.perplexity.ai", "https://perplexity.ai"],
  copilot: ["https://copilot.microsoft.com"],
  mistral: ["https://chat.mistral.ai"],
  meta: ["https://www.meta.ai"],
  kimi: ["https://www.kimi.com", "https://www.kimi.ai"],
  doubao: ["https://www.doubao.com"],
  qwen: ["https://chat.qwen.ai"],
  qianwen: ["https://www.qianwen.com"],
  yuanbao: ["https://yuanbao.tencent.com"],
  zai: ["https://chat.z.ai"],
  aimode: ["https://www.google.com"],
  geminienterprise: ["https://enterprise.gemini.google.com"],
};

/*
 * Google Search runs on each country's own domain too
 * (www.google.fr, www.google.co.uk, www.google.com.br), and AI
 * Mode with it.
 */
const GOOGLE_SEARCH_ORIGIN =
  /^https:\/\/www\.google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;

export const CHAT_SITE_NAMES: Record<ChatSite, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  deepseek: "DeepSeek",
  grok: "Grok",
  perplexity: "Perplexity",
  copilot: "Copilot",
  mistral: "Mistral",
  meta: "Meta AI",
  kimi: "Kimi",
  doubao: "Doubao",
  qwen: "Qwen",
  qianwen: "Qianwen",
  yuanbao: "Yuanbao",
  zai: "Z.ai",
  aimode: "Google AI Mode",
  geminienterprise: "Gemini Enterprise",
};

/* The page the popup opens for a site */
export const CHAT_SITE_START_URLS: Record<ChatSite, string> = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/new",
  gemini: "https://gemini.google.com/app",
  deepseek: "https://chat.deepseek.com/",
  grok: "https://grok.com/",
  perplexity: "https://www.perplexity.ai/",
  copilot: "https://copilot.microsoft.com/",
  mistral: "https://chat.mistral.ai/chat",
  meta: "https://www.meta.ai/",
  kimi: "https://www.kimi.com/",
  doubao: "https://www.doubao.com/chat/",
  qwen: "https://chat.qwen.ai/",
  qianwen: "https://www.qianwen.com/",
  yuanbao: "https://yuanbao.tencent.com/chat",
  zai: "https://chat.z.ai/",
  aimode: "https://www.google.com/search?udm=50",
  geminienterprise: "https://enterprise.gemini.google.com/",
};

/*
 * Sites read from the page rather than an API (see
 * dom-conversation.ts): only the open conversation can be exported,
 * so "Save many chats" isn't offered there.
 */
export const PAGE_READ_SITES: readonly ChatSite[] = [
  "mistral",
  "meta",
  "aimode",
  "geminienterprise",
];

/*
 * Sites the manifests don't give content.js: a site added there is
 * a new permission, and Google Search is every person's search
 * page. The popup and the copy shortcut put it into the tab
 * themselves (with "activeTab" and "scripting", which ask for
 * nothing), so only the tab the person opened AI Exporter on is
 * read - one chat at a time, never in the background.
 */
export const ON_DEMAND_SITES: readonly ChatSite[] = ["aimode", "geminienterprise"];

export function isChatSite(value: unknown): value is ChatSite {
  return (CHAT_SITES as readonly unknown[]).includes(value);
}

export function getChatSite(url: string | undefined): ChatSite | null {
  if (!url) {
    return null;
  }

  try {
    const { origin } = new URL(url);

    return (
      CHAT_SITES.find((site) => CHAT_SITE_ORIGINS[site].includes(origin)) ??
      (GOOGLE_SEARCH_ORIGIN.test(origin) ? "aimode" : null)
    );
  } catch {
    return null;
  }
}

/* The name over a message: "User", or the AI's ("ChatGPT", "Claude") */
export function roleLabel(
  role: "user" | "assistant",
  tabUrl: string | undefined,
): string {
  const site = getChatSite(tabUrl);

  return role === "user" ? "User" : site ? CHAT_SITE_NAMES[site] : "Assistant";
}

/*
 * Whether the URL is a conversation the content script can
 * export, rather than another page of the site (a new chat,
 * the home page, settings). The popup asks the person to open
 * a conversation first instead of letting the export fail.
 *
 * These are the patterns content.ts and the site modules read
 * the conversation ID with: getConversationIdFromUrl() there,
 * and getClaudeConversationId(), getGeminiConversationId(),
 * getDeepSeekConversationId(), getGrokConversationId(),
 * getPerplexityThreadSlug() and those of the sites added in 2.4.
 * Importing those would pull the site modules out of content.js
 * into a shared chunk, so they're repeated, and
 * tests/chat-sites.test.ts checks that they agree.
 */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const GEMINI_CONVERSATION_PATH =
  /^(?:\/u\/\d+)?\/(?:app|gem\/[^/]+)\/[A-Za-z0-9_-]{1,128}\/?$/;

const DEEPSEEK_CONVERSATION_PATH = /^\/a\/[A-Za-z0-9_-]+\/s\/[A-Za-z0-9_-]{1,128}\/?$/;

const GROK_CONVERSATION_PATH =
  /^(?:\/[a-z]{2}(?:-[A-Za-z]{2,4})?)?\/(?:c|chat)\/([0-9a-f-]{36})\/?$/i;

const PERPLEXITY_THREAD_PATH = /^\/search\/[^/]{1,512}\/?$/;

const CONVERSATION_PATHS: Partial<Record<ChatSite, RegExp>> = {
  copilot: /^\/chats\/[A-Za-z0-9_-]{8,128}\/?$/,
  mistral: /^\/chat\/(?!projects(?:\/|$))[A-Za-z0-9_-]{8,128}\/?$/,
  kimi: /^\/chat\/(?!history\/?$)[A-Za-z0-9_-]{8,128}\/?$/,
  doubao: /^\/chat\/\d{4,32}\/?$/,
  qwen: /^\/c\/[A-Za-z0-9_-]{8,128}\/?$/,
  qianwen: /^\/chat\/[A-Za-z0-9_-]{8,128}\/?$/,
  yuanbao: /^\/chat\/[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{8,128}\/?$/,
  zai: /^\/c\/[A-Za-z0-9_-]{8,128}\/?$/,
  // Meta AI's conversation addresses vary; any page but the start one.
  meta: /^\/(?!$)[^?#]+$/,
  geminienterprise: /\/sessions\/[A-Za-z0-9_-]{1,128}\/?$/,
};

/*
 * An AI Mode thread is a search with udm=50, its first question in
 * q and, once it has an answer, its id in mtid.
 */
function isAiModeThread(url: URL): boolean {
  return (
    url.pathname === "/search" &&
    url.searchParams.get("udm") === "50" &&
    Boolean(url.searchParams.get("q") || url.searchParams.get("mtid"))
  );
}

function hasConversationId(site: ChatSite, url: URL): boolean {
  const { pathname } = url;

  switch (site) {
    case "chatgpt":
      return /\/c\/[0-9a-f-]{36}(?:\/|$)/i.test(pathname);
    case "claude": {
      const id = pathname.match(/\/chat\/([0-9a-f-]{36})(?:\/|$)/i)?.[1];

      return id !== undefined && UUID_PATTERN.test(id);
    }
    case "gemini":
      return GEMINI_CONVERSATION_PATH.test(pathname);
    case "deepseek":
      return DEEPSEEK_CONVERSATION_PATH.test(pathname);
    case "grok": {
      const id = pathname.match(GROK_CONVERSATION_PATH)?.[1];

      return id !== undefined && UUID_PATTERN.test(id);
    }
    case "perplexity":
      return PERPLEXITY_THREAD_PATH.test(pathname);
    case "aimode":
      return isAiModeThread(url);
    default:
      return CONVERSATION_PATHS[site]?.test(pathname) ?? false;
  }
}

export function isChatConversationUrl(url: string | undefined): boolean {
  const site = getChatSite(url);

  return site !== null && hasConversationId(site, new URL(url!));
}

/* Google Search's name in each language, as Google's own tabs show it */
const GOOGLE_SEARCH = [
  "Google\\s+(?:Search|Suche|Zoeken|Търсене|検索|검색|搜索|搜尋)",
  "Google'da\\s+Ara",
  "Google-(?:søgning|haku|søk|keresés)",
  "(?:Recherche|Pesquisa|Penelusuran|Căutare|Αναζήτηση|بحث|Пошук)\\s+Google",
  "(?:Buscar|Cerca)\\s+con\\s+Google",
  "Szukaj\\s+w\\s+Google",
  "Поиск\\s+в\\s+Google",
  "Tìm\\s+trên\\s+Google",
  "Hledat\\s+Googlem",
  "Sök\\s+på\\s+Google",
  "חיפוש\\s+ב-Google",
  "ค้นหาด้วย\\s+Google",
].join("|");

const SITE_SUFFIX = new RegExp(
  `\\s*[-|·–—_]\\s*(?:ChatGPT|Claude|(?:Google\\s+)?Gemini(?:\\s+Enterprise)?|${GOOGLE_SEARCH}|DeepSeek|Grok|Perplexity(?:\\s+AI)?|(?:Microsoft\\s+)?Copilot|Le\\s+Chat(?:\\s+(?:by\\s+)?Mistral(?:\\s+AI)?)?|Mistral(?:\\s+AI)?|Meta\\s+AI|Kimi(?:\\s+AI)?|豆包|Doubao|Qwen(?:\\s+Chat)?|通义千问|千问|Qianwen|腾讯元宝|元宝|Yuanbao|Z\\.ai(?:\\s+Chat)?)\\s*$`,
  "i",
);

/*
 * The sites end the tab title with their own name ("Trip ideas
 * - ChatGPT", "Trip ideas - Claude", "Trip ideas - Google
 * Gemini", "Trip ideas - DeepSeek"); exports are named and titled
 * after the conversation alone. AI Mode's tab is its first question
 * and Google Search's name in the page's language ("- Google
 * Search", "- Recherche Google", "- Google 検索"): only the names
 * in GOOGLE_SEARCH, so a chat called "Budget - Google Sheets" keeps
 * its name. Gemini also puts an invisible left-to-right mark in
 * front of its titles, which is dropped too.
 */
export function stripChatSiteSuffix(title: string): string {
  return title
    .replace(/^[\u{200E}\u{200F}]+|[\u{200E}\u{200F}]+$/gu, "")
    .replace(SITE_SUFFIX, "")
    .trim();
}
