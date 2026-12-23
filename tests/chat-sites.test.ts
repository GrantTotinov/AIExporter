import { describe, expect, it } from "vitest";
import {
  CHAT_SITES,
  CHAT_SITE_ORIGINS,
  CHAT_SITE_START_URLS,
  ON_DEMAND_SITES,
  PAGE_READ_SITES,
  getChatSite,
  isChatConversationUrl,
  isChatSite,
  roleLabel,
  stripChatSiteSuffix,
} from "../src/chat-sites";
import chromeManifest from "../manifest.chrome.json";
import firefoxManifest from "../manifest.firefox.json";
import { getClaudeConversationId } from "../src/claude-conversation";
import { getGeminiConversationId } from "../src/gemini-conversation";
import { getDeepSeekConversationId } from "../src/deepseek-conversation";
import { getGrokConversationId } from "../src/grok-conversation";
import { getPerplexityThreadSlug } from "../src/perplexity-conversation";
import { getKimiConversationId } from "../src/kimi-conversation";
import { getDoubaoConversationId } from "../src/doubao-conversation";
import { getQwenConversationId } from "../src/qwen-conversation";
import { getQianwenConversationId } from "../src/qianwen-conversation";
import { getYuanbaoConversationId } from "../src/yuanbao-conversation";
import { getCopilotConversationId } from "../src/copilot-conversation";

describe("getChatSite", () => {
  it("recognizes ChatGPT and Claude conversation URLs", () => {
    expect(
      getChatSite("https://chatgpt.com/c/0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b"),
    ).toBe("chatgpt");
    expect(
      getChatSite(
        "https://claude.ai/chat/0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b",
      ),
    ).toBe("claude");
  });

  it("recognizes Gemini conversation URLs", () => {
    expect(getChatSite("https://gemini.google.com/app/e87b6c6ac16404a5")).toBe(
      "gemini",
    );
    expect(
      getChatSite(
        "https://gemini.google.com/u/1/gem/coding-partner/e87b6c6ac16404a5",
      ),
    ).toBe("gemini");
  });

  it("recognizes DeepSeek, Grok and Perplexity", () => {
    expect(getChatSite("https://chat.deepseek.com/a/chat/s/abc123")).toBe(
      "deepseek",
    );
    expect(
      getChatSite("https://grok.com/c/0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b"),
    ).toBe("grok");
    expect(getChatSite("https://www.perplexity.ai/search/rice-abc")).toBe(
      "perplexity",
    );
    expect(getChatSite("https://perplexity.ai/search/rice-abc")).toBe(
      "perplexity",
    );
  });

  it("recognizes Kimi on both of its addresses", () => {
    expect(getChatSite("https://www.kimi.com/chat/d1k2a3b4c5e6f7g8h9i0")).toBe("kimi");
    expect(getChatSite("https://www.kimi.ai/chat/d1k2a3b4c5e6f7g8h9i0")).toBe("kimi");
    expect(getChatSite("https://www.kimi.ai.example.com/chat/1")).toBeNull();
    expect(getChatSite("http://www.kimi.ai/chat/1")).toBeNull();
  });

  it("recognizes the sites' other pages too (the content script decides what's exportable)", () => {
    expect(getChatSite("https://claude.ai/new")).toBe("claude");
    expect(getChatSite("https://chatgpt.com/")).toBe("chatgpt");
    expect(getChatSite("https://gemini.google.com/app")).toBe("gemini");
  });

  it("rejects other origins, including look-alikes and plain http", () => {
    expect(getChatSite("https://example.com/chat/123")).toBeNull();
    expect(getChatSite("https://claude.ai.example.com/chat/123")).toBeNull();
    expect(getChatSite("https://api.claude.ai/chat/123")).toBeNull();
    expect(getChatSite("http://claude.ai/chat/123")).toBeNull();
    expect(
      getChatSite("https://gemini.google.com.example.com/app/1"),
    ).toBeNull();
    expect(getChatSite("http://gemini.google.com/app/1")).toBeNull();
    // Google Search (AI Mode's site), not Gemini
    expect(getChatSite("https://www.google.com/gemini")).toBe("aimode");
    expect(getChatSite("chrome://extensions")).toBeNull();
    expect(getChatSite("https://deepseek.com/")).toBeNull();
    expect(getChatSite("https://chat.deepseek.com.example.com/")).toBeNull();
    expect(getChatSite("http://chat.deepseek.com/a/chat/s/1")).toBeNull();
    expect(getChatSite("https://x.com/i/grok")).toBeNull();
    expect(getChatSite("https://grok.com.example.com/c/1")).toBeNull();
    expect(getChatSite("https://labs.perplexity.ai/")).toBeNull();
    expect(getChatSite("http://www.perplexity.ai/search/1")).toBeNull();
  });

  it("recognizes Google AI Mode on Google's country domains, and Gemini Enterprise", () => {
    for (const host of ["www.google.com", "www.google.fr", "www.google.co.uk", "www.google.com.br", "www.google.bg"]) {
      expect(getChatSite(`https://${host}/search?q=x&udm=50`), host).toBe("aimode");
    }

    expect(getChatSite("https://enterprise.gemini.google.com/cid/1/sessions/2")).toBe("geminienterprise");

    for (const url of [
      "http://www.google.com/search?udm=50",
      "https://google.com/search?udm=50",
      "https://mail.google.com/mail/u/0/",
      "https://docs.google.com/document/d/1",
      "https://www.google.example.com/search?udm=50",
      "https://www.google.evil/search?udm=50",
      "https://www.google.com.evil.example/search?udm=50",
    ]) {
      expect(getChatSite(url), url).toBeNull();
    }
  });

  it("returns null for a missing or malformed URL", () => {
    expect(getChatSite(undefined)).toBeNull();
    expect(getChatSite("")).toBeNull();
    expect(getChatSite("not a url")).toBeNull();
  });
});

describe("isChatSite", () => {
  it("knows the sites by their ids only", () => {
    for (const site of CHAT_SITES) {
      expect(isChatSite(site)).toBe(true);
    }

    expect(isChatSite("ChatGPT")).toBe(false);
    expect(isChatSite("bing")).toBe(false);
    expect(isChatSite("")).toBe(false);
    expect(isChatSite(null)).toBe(false);
    expect(isChatSite("toString")).toBe(false);
  });
});

/* Every content script pattern is "https://<host>/*". */
function matchesPattern(pattern: string, url: string): boolean {
  return pattern.endsWith("/*") && url.startsWith(pattern.slice(0, -1));
}

describe.each([
  ["Chrome", chromeManifest],
  ["Firefox", firefoxManifest],
])("the %s manifest", (_browser, manifest) => {
  const patterns = manifest.content_scripts.flatMap((script) => script.matches);

  it("gives every chat site's pages the content script", () => {
    for (const site of CHAT_SITES.filter((site) => !ON_DEMAND_SITES.includes(site))) {
      expect(
        patterns.some((pattern) =>
          matchesPattern(pattern, CHAT_SITE_START_URLS[site]),
        ),
        site,
      ).toBe(true);
    }
  });

  it("gives it to no other site", () => {
    for (const pattern of patterns) {
      expect(
        CHAT_SITES.some((site) =>
          CHAT_SITE_ORIGINS[site].some((origin) =>
            matchesPattern(pattern, `${origin}/`),
          ),
        ),
        pattern,
      ).toBe(true);
    }
  });

  it("leaves out the sites AI Exporter is put into on demand, and can put it in", () => {
    for (const site of ON_DEMAND_SITES) {
      expect(
        patterns.some((pattern) => matchesPattern(pattern, CHAT_SITE_START_URLS[site])),
        site,
      ).toBe(false);
      // Only the open chat: the backup and "Save many chats" can't reach them
      expect(PAGE_READ_SITES, site).toContain(site);
    }

    expect(manifest.permissions).toEqual(expect.arrayContaining(["activeTab", "scripting"]));
  });

  it("gives it to Kimi on both of its addresses", () => {
    for (const origin of CHAT_SITE_ORIGINS.kimi) {
      expect(
        patterns.some((pattern) => matchesPattern(pattern, `${origin}/`)),
        origin,
      ).toBe(true);
    }
  });
});

describe("stripChatSiteSuffix", () => {
  it("removes the site name the tab title ends with", () => {
    expect(stripChatSiteSuffix("Trip ideas - ChatGPT")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("Trip ideas - Claude")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("Trip ideas | Claude")).toBe("Trip ideas");
  });

  it("leaves a title without the suffix alone", () => {
    expect(stripChatSiteSuffix("Ask Claude about Rust")).toBe(
      "Ask Claude about Rust",
    );
    expect(stripChatSiteSuffix("  Claude  ")).toBe("Claude");
  });

  it("only removes the trailing site name", () => {
    expect(stripChatSiteSuffix("ChatGPT vs Claude - Claude")).toBe(
      "ChatGPT vs Claude",
    );
    expect(stripChatSiteSuffix("Gemini vs Claude - Google Gemini")).toBe(
      "Gemini vs Claude",
    );
  });

  it("removes Gemini's suffix and the invisible mark in front of its titles", () => {
    expect(stripChatSiteSuffix("Trip ideas - Google Gemini")).toBe(
      "Trip ideas",
    );
    expect(stripChatSiteSuffix("\u{200E}Trip ideas - Google Gemini")).toBe(
      "Trip ideas",
    );
    expect(stripChatSiteSuffix("Trip ideas - Gemini")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("\u{200E}Google Gemini")).toBe("Google Gemini");
  });

  it("removes DeepSeek's, Grok's and Perplexity's suffixes", () => {
    expect(stripChatSiteSuffix("Trip ideas - DeepSeek")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("Trip ideas - Grok")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("Trip ideas | Perplexity")).toBe("Trip ideas");
    expect(stripChatSiteSuffix("Trip ideas \u2014 Perplexity AI")).toBe(
      "Trip ideas",
    );
    expect(stripChatSiteSuffix("Grok vs DeepSeek \u00B7 Grok")).toBe(
      "Grok vs DeepSeek",
    );
  });

  it("removes the suffixes of the sites added in 2.4", () => {
    for (const title of [
      "Trip ideas - Microsoft Copilot",
      "Trip ideas | Le Chat",
      "Trip ideas - Mistral AI",
      "Trip ideas - Meta AI",
      "Trip ideas - Kimi",
      "Trip ideas - 豆包",
      "Trip ideas - Qwen Chat",
      "Trip ideas - 千问",
      "Trip ideas - 腾讯元宝",
      "Trip ideas - Z.ai Chat",
    ]) {
      expect(stripChatSiteSuffix(title), title).toBe("Trip ideas");
    }
  });

  it("removes Google Search's name in the page's language, and Gemini Enterprise's", () => {
    for (const title of [
      "Trip ideas - Google Search",
      "Trip ideas - Recherche Google",
      "Trip ideas - Google Suche",
      "Trip ideas - Buscar con Google",
      "Trip ideas - Поиск в Google",
      "Trip ideas - Google 検索",
      "Trip ideas - Gemini Enterprise",
    ]) {
      expect(stripChatSiteSuffix(title), title).toBe("Trip ideas");
    }

    // Only the last part, and only one around "Google"
    expect(stripChatSiteSuffix("Google - Bing - Google Search")).toBe("Google - Bing");
    expect(stripChatSiteSuffix("Is Google evil? - ChatGPT")).toBe("Is Google evil?");
  });

  it("knows Google Search's name in every language Google gives it", () => {
    // As Google's tabs show them (hl=en, fr, de, es, it, pt, nl, pl, ru, uk, bg, tr, ja, ko, zh-CN, zh-TW, id, vi, ar, cs, sv, da, fi, no, el, he, th, ro, hu)
    for (const name of [
      "Google Search", "Recherche Google", "Google Suche", "Buscar con Google", "Cerca con Google",
      "Pesquisa Google", "Google Zoeken", "Szukaj w Google", "Поиск в Google", "Пошук Google",
      "Google Търсене", "Google'da Ara", "Google 検索", "Google 검색", "Google 搜索", "Google 搜尋",
      "Penelusuran Google", "Tìm trên Google", "بحث Google\u200F", "Hledat Googlem", "Sök på Google",
      "Google-søgning", "Google-haku", "Google-søk", "Αναζήτηση Google", "חיפוש ב-Google",
      "ค้นหาด้วย Google", "Căutare Google", "Google-keresés",
    ]) {
      expect(stripChatSiteSuffix(`xyzzy - ${name}`), name).toBe("xyzzy");
    }
  });

  it("keeps a chat's own ending that only mentions Google", () => {
    for (const title of [
      "Budget formulas - Google Sheets",
      "OAuth setup - Login with Google",
      "Ads for my shop - Google Ads",
      "Directions - Google Maps",
      "Hey Google - smart home",
    ]) {
      expect(stripChatSiteSuffix(title), title).toBe(title);
    }
  });
});

describe("isChatConversationUrl", () => {
  const UUID = "0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

  it("recognizes ChatGPT conversations, in GPTs and projects too", () => {
    expect(isChatConversationUrl(`https://chatgpt.com/c/${UUID}`)).toBe(true);
    expect(
      isChatConversationUrl(
        `https://chatgpt.com/g/g-abc123-trip-helper/c/${UUID}`,
      ),
    ).toBe(true);
    expect(
      isChatConversationUrl(
        `https://chatgpt.com/g/g-p-6812ab/project/c/${UUID}?model=gpt-5`,
      ),
    ).toBe(true);
  });

  it("rejects ChatGPT pages that aren't a conversation", () => {
    expect(isChatConversationUrl("https://chatgpt.com/")).toBe(false);
    expect(isChatConversationUrl("https://chatgpt.com/gpts")).toBe(false);
    expect(isChatConversationUrl(`https://chatgpt.com/share/${UUID}`)).toBe(
      false,
    );
  });

  it.each([
    `/chat/${UUID}`,
    `/chat/${UUID}/`,
    "/chat/not-a-uuid",
    "/chat/------------------------------------",
    "/new",
    "/recents",
    `/project/${UUID}`,
    "/",
  ])("agrees with the content script on claude.ai%s", (pathname) => {
    expect(isChatConversationUrl(`https://claude.ai${pathname}`)).toBe(
      getClaudeConversationId(pathname) !== null,
    );
  });

  it.each([
    "/app/e87b6c6ac16404a5",
    "/app/e87b6c6ac16404a5/",
    "/u/1/app/e87b6c6ac16404a5",
    "/gem/coding-partner/e87b6c6ac16404a5",
    "/u/2/gem/coding-partner/e87b6c6ac16404a5",
    "/app",
    "/app/",
    "/gems/view",
    "/u/1/app",
    "/",
  ])("agrees with the content script on gemini.google.com%s", (pathname) => {
    expect(isChatConversationUrl(`https://gemini.google.com${pathname}`)).toBe(
      getGeminiConversationId(pathname) !== null,
    );
  });

  it.each([
    "/a/chat/s/7f3e2b1a-0c4d-4e5f-8a9b-1c2d3e4f5a6b",
    "/a/chat/s/abc_DEF-123/",
    "/a/chat/s/",
    "/a/chat/",
    "/a/chat/s/abc/def",
    "/a/chat/s/a.b",
    "/sign_in",
    "/",
  ])("agrees with the content script on chat.deepseek.com%s", (pathname) => {
    expect(isChatConversationUrl(`https://chat.deepseek.com${pathname}`)).toBe(
      getDeepSeekConversationId(pathname) !== null,
    );
  });

  it.each([
    `/c/${UUID}`,
    `/c/${UUID}/`,
    `/chat/${UUID}`,
    `/en/c/${UUID}`,
    `/zh-Hans/c/${UUID}`,
    `/c/${UUID}/files`,
    `/project/${UUID}`,
    "/c/not-a-uuid",
    "/c/------------------------------------",
    "/imagine",
    "/",
  ])("agrees with the content script on grok.com%s", (pathname) => {
    expect(isChatConversationUrl(`https://grok.com${pathname}`)).toBe(
      getGrokConversationId(pathname) !== null,
    );
  });

  it.each([
    "/search/how-to-cook-rice-4kT3x7mRQ2yC1x0Pz6Hn8Q",
    "/search/how-to-cook-rice-4kT3x7mRQ2yC1x0Pz6Hn8Q/",
    "/search/%E4%BD%A0%E5%A5%BD-abc",
    "/search/a/b",
    "/search/",
    "/search",
    "/discover",
    "/library",
    "/",
  ])("agrees with the content script on www.perplexity.ai%s", (pathname) => {
    expect(isChatConversationUrl(`https://www.perplexity.ai${pathname}`)).toBe(
      getPerplexityThreadSlug(pathname) !== null,
    );
  });

  it.each([
    ["https://www.kimi.com", getKimiConversationId, ["/chat/d1k2a3b4c5e6f7g8h9i0", "/chat/history", "/chat/", "/"]],
    ["https://www.kimi.ai", getKimiConversationId, ["/chat/d1k2a3b4c5e6f7g8h9i0", "/chat/history", "/chat/", "/"]],
    ["https://www.doubao.com", getDoubaoConversationId, ["/chat/7356014282391", "/chat/local_1", "/chat/", "/"]],
    ["https://chat.qwen.ai", getQwenConversationId, [`/c/${UUID}`, "/c/", "/", "/p/abc"]],
    ["https://chat.z.ai", getQwenConversationId, [`/c/${UUID}`, "/c/", "/"]],
    ["https://www.qianwen.com", getQianwenConversationId, ["/chat/a1b2c3d4e5f6", "/chat/", "/group/a1b2c3d4e5f6"]],
    [
      "https://yuanbao.tencent.com",
      getYuanbaoConversationId,
      [`/chat/naQivTmsDa/${UUID}`, "/chat/naQivTmsDa", "/chat", "/"],
    ],
    ["https://copilot.microsoft.com", getCopilotConversationId, ["/chats/AbCdEf123456", "/chats/", "/"]],
  ] as const)("agrees with the content script on %s", (origin, getId, paths) => {
    for (const pathname of paths) {
      expect(isChatConversationUrl(`${origin}${pathname}`), pathname).toBe(getId(pathname) !== null);
    }
  });

  it("takes any page but the start one of the sites read from the page", () => {
    expect(isChatConversationUrl(`https://chat.mistral.ai/chat/${UUID}`)).toBe(true);
    expect(isChatConversationUrl("https://chat.mistral.ai/chat")).toBe(false);
    expect(isChatConversationUrl("https://chat.mistral.ai/chat/projects/abc12345678")).toBe(false);
    expect(isChatConversationUrl("https://www.meta.ai/prompt/abc")).toBe(true);
    expect(isChatConversationUrl("https://www.meta.ai/")).toBe(false);
  });

  it("takes an AI Mode thread, not a search or AI Mode's start page", () => {
    expect(isChatConversationUrl("https://www.google.com/search?q=tallest+peak&udm=50&mtid=abc")).toBe(true);
    expect(isChatConversationUrl("https://www.google.fr/search?udm=50&q=plus+haut+sommet")).toBe(true);
    expect(isChatConversationUrl("https://www.google.com/search?udm=50&mtid=abc&aep=26")).toBe(true);
    expect(isChatConversationUrl("https://www.google.com/search?udm=50")).toBe(false);
    expect(isChatConversationUrl("https://www.google.com/search?q=tallest+peak")).toBe(false);
    expect(isChatConversationUrl("https://www.google.com/search?q=x&udm=2")).toBe(false);
    expect(isChatConversationUrl("https://www.google.com/maps?q=x&udm=50")).toBe(false);
    expect(isChatConversationUrl("https://www.google.com/")).toBe(false);
  });

  it("takes a Gemini Enterprise session", () => {
    expect(
      isChatConversationUrl(
        "https://enterprise.gemini.google.com/cid/dd8c1999-9202-4418-8a07-64d6bbac6b73/sessions/3886901834731749376?hl=fr",
      ),
    ).toBe(true);
    expect(isChatConversationUrl("https://enterprise.gemini.google.com/cid/dd8c1999-9202-4418-8a07-64d6bbac6b73")).toBe(false);
    expect(isChatConversationUrl("https://enterprise.gemini.google.com/")).toBe(false);
  });

  it("rejects other sites and missing URLs", () => {
    expect(isChatConversationUrl(`https://example.com/c/${UUID}`)).toBe(false);
    expect(isChatConversationUrl(undefined)).toBe(false);
    expect(isChatConversationUrl("not a url")).toBe(false);
  });
});

describe("roleLabel", () => {
  it("names the reply after the AI that wrote it", () => {
    expect(roleLabel("user", "https://claude.ai/chat/1")).toBe("User");
    expect(roleLabel("assistant", "https://claude.ai/chat/1")).toBe("Claude");
    expect(roleLabel("assistant", "https://gemini.google.com/app/1")).toBe("Gemini");
    expect(roleLabel("assistant", "https://example.com/")).toBe("Assistant");
    expect(roleLabel("assistant", undefined)).toBe("Assistant");
  });
});
