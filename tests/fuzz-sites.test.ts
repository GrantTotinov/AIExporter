// @vitest-environment jsdom
// @vitest-environment-options {"url": "https://chatgpt.com/c/6ac98449-b5bc-83eb-ae8a-4d106de5aaa0"}
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { loadContentScript, PNG_BASE64, PNG_BYTES } from "./content-harness";
import * as claude from "../src/claude-conversation";
import * as copilot from "../src/copilot-conversation";
import * as deepseek from "../src/deepseek-conversation";
import * as doubao from "../src/doubao-conversation";
import * as gemini from "../src/gemini-conversation";
import * as grok from "../src/grok-conversation";
import * as kimi from "../src/kimi-conversation";
import * as perplexity from "../src/perplexity-conversation";
import * as qianwen from "../src/qianwen-conversation";
import * as qwen from "../src/qwen-conversation";
import * as yuanbao from "../src/yuanbao-conversation";
import { parseChatGptConversationList } from "../src/conversation-list";
import { convertChatGptComponents } from "../src/chatgpt-components";
import { parseConversationsJson } from "../src/chat-archive";

/*
 * ---------------------------------------------------------
 * WHEN A SITE CHANGES ITS ANSWERS
 * ---------------------------------------------------------
 *
 * Chat sites change their private APIs without notice. When an
 * answer comes back in a shape AI Exporter doesn't expect, it may
 * say so ("... returned an unexpected format"), but it must never
 * crash with a JavaScript error - its message ("Cannot read
 * properties of null") is what the person would be shown.
 */

const CRASH_RE =
  /cannot read|cannot convert|is not a function|is not iterable|is not defined|undefined|null|maximum call stack|invalid array length|\[object /i;

function makeRandom(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed / 2 ** 31;
  };
}

// Keys the sites' answers really use, so garbage reaches deep code
const KEYS = [
  "data", "messages", "chat_messages", "content", "parts", "mapping", "role", "sender",
  "text", "uuid", "id", "children", "parent", "turns", "entries", "responses", "items",
  "list", "result", "conversation", "message", "author", "create_time", "current_node",
  "chat", "history", "blocks", "files", "attachments", "sources", "citations", "metadata",
  "biz_data", "chat_session", "chat_messages", "fragments", "type", "model", "query_str",
  "answer", "convs", "speechesV2", "msg_list", "list", "chats", "currentId", "nodes",
  "response", "responseId", "query", "blocks", "web_results", "url", "title", "name",
  "files_v2", "file_kind", "extracted_content", "file_name", "status", "code", "success",
];

function garbage(random: () => number, depth = 0): unknown {
  const pick = random();

  if (depth > 4 || pick < 0.35) {
    const leaves: unknown[] = [
      null, undefined, "", "x", "😀", " ", "0", 0, -1, 1.5, 1e308, true, false,
      "https://example.com", "<script>", "\u0000", "a".repeat(3000), [], {},
    ];

    return leaves[Math.floor(random() * leaves.length)];
  }

  if (pick < 0.6) {
    return Array.from({ length: Math.floor(random() * 4) }, () => garbage(random, depth + 1));
  }

  const object: Record<string, unknown> = {};

  for (let index = Math.floor(random() * 5); index > 0; index--) {
    object[KEYS[Math.floor(random() * KEYS.length)]] = garbage(random, depth + 1);
  }

  return object;
}

/* Runs `call`; a thrown error must be a deliberate one, not a crash */
function expectNoCrash(name: string, input: unknown, call: () => unknown): void {
  try {
    call();
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);

    expect(
      error instanceof TypeError || error instanceof RangeError || CRASH_RE.test(message),
      `${name}(${JSON.stringify(input)?.slice(0, 300)}) crashed: ${message}`,
    ).toBe(false);
  }
}

type Converter = (...args: unknown[]) => unknown;
const any = (fn: unknown) => fn as Converter;

/* Each takes whatever the site answered */
const ON_ANYTHING: [string, Converter][] = [
  ["parseClaudeConversationList", any(claude.parseClaudeConversationList)],
  ["getClaudeChatOrganizationIds", any(claude.getClaudeChatOrganizationIds)],
  ["convertCopilotHistory", any(copilot.convertCopilotHistory)],
  ["parseCopilotConversationList", any(copilot.parseCopilotConversationList)],
  ["unwrapDeepSeekResponse", any(deepseek.unwrapDeepSeekResponse)],
  ["parseDeepSeekSessionList", any(deepseek.parseDeepSeekSessionList)],
  ["convertDeepSeekConversation", any(deepseek.convertDeepSeekConversation)],
  ["parseDoubaoMessagesPage", any(doubao.parseDoubaoMessagesPage)],
  ["parseDoubaoConversationList", any(doubao.parseDoubaoConversationList)],
  ["parseGrokResponseNodes", any(grok.parseGrokResponseNodes)],
  ["parseGrokResponses", any(grok.parseGrokResponses)],
  ["parseGrokConversationList", any(grok.parseGrokConversationList)],
  ["parseKimiMessagesPage", any(kimi.parseKimiMessagesPage)],
  ["parseKimiConversationList", any(kimi.parseKimiConversationList)],
  ["kimiModel", any(kimi.kimiModel)],
  ["parsePerplexityThread", any(perplexity.parsePerplexityThread)],
  ["parsePerplexityThreadList", any(perplexity.parsePerplexityThreadList)],
  ["unwrapQianwen", any(qianwen.unwrapQianwen)],
  ["convertQwenChat", any(qwen.convertQwenChat)],
  ["parseQwenConversationList", any(qwen.parseQwenConversationList)],
  ["zaiMessageIds", any(qwen.zaiMessageIds)],
  ["convertZaiChat", any(qwen.convertZaiChat)],
  ["parseZaiConversationList", any(qwen.parseZaiConversationList)],
  ["unwrapYuanbao", any(yuanbao.unwrapYuanbao)],
  ["parseChatGptConversationList", any(parseChatGptConversationList)],
];

/* Each takes a record the code above already checked is one */
const ON_RECORD: [string, Converter][] = [
  ["resolveClaudeActiveBranch", any(claude.resolveClaudeActiveBranch)],
  ["parseQianwenTurnsPage", any(qianwen.parseQianwenTurnsPage)],
  ["parseQianwenConversationList", any(qianwen.parseQianwenConversationList)],
  ["parseYuanbaoDetailPage", any(yuanbao.parseYuanbaoDetailPage)],
  ["parseYuanbaoConversationList", any(yuanbao.parseYuanbaoConversationList)],
  ["activeChain", any(qwen.activeChain)],
];

/* Each takes a list of records the code above already picked out */
const ON_RECORDS: [string, Converter][] = [
  ["convertClaudeMessages", any(claude.convertClaudeMessages)],
  ["convertDoubaoMessages", any(doubao.convertDoubaoMessages)],
  ["convertKimiMessages", any(kimi.convertKimiMessages)],
  ["convertQianwenTurns", any(qianwen.convertQianwenTurns)],
  ["convertYuanbaoConversation", any(yuanbao.convertYuanbaoConversation)],
];

/* Each takes a list of anything */
const ON_LIST: [string, Converter][] = [
  ["convertGeminiTurns", any(gemini.convertGeminiTurns)],
  ["convertGrokResponses", any(grok.convertGrokResponses)],
  ["convertPerplexityEntries", any(perplexity.convertPerplexityEntries)],
];

/* Each takes the text the site answered */
const ON_TEXT: [string, Converter][] = [
  ["parseGeminiTurnsPage", any(gemini.parseGeminiTurnsPage)],
  ["parseGeminiConversationList", any(gemini.parseGeminiConversationList)],
  ["convertChatGptComponents", any(convertChatGptComponents)],
  ["parseConversationsJson", any(parseConversationsJson)],
];

describe("every site's converter on answers in a shape it doesn't expect", () => {
  it("never crashes on any value", () => {
    const random = makeRandom(Number(process.env.FUZZ_SEED ?? 4242));

    for (let round = 0; round < 400; round++) {
      const input = garbage(random);
      const second = garbage(random);

      for (const [name, convert] of ON_ANYTHING) {
        expectNoCrash(name, input, () => convert(input, second));
      }
    }
  });

  it("never crashes on any record or list of them", () => {
    const random = makeRandom(Number(process.env.FUZZ_SEED ?? 99));
    const asRecord = (value: unknown) =>
      value && typeof value === "object" && !Array.isArray(value) ? value : { data: value };

    for (let round = 0; round < 400; round++) {
      const input = asRecord(garbage(random));
      const length = Math.floor(random() * 5);
      const recordList = Array.from({ length }, () => asRecord(garbage(random)));
      const list = Array.from({ length }, () => garbage(random));

      for (const [name, convert] of ON_RECORD) {
        expectNoCrash(name, input, () => convert(input, garbage(random)));
      }

      for (const [name, convert] of ON_RECORDS) {
        expectNoCrash(name, recordList, () => convert(recordList, garbage(random)));
      }

      for (const [name, convert] of ON_LIST) {
        expectNoCrash(name, list, () => convert(list, garbage(random)));
      }
    }
  });

  it("never crashes on any text", () => {
    const random = makeRandom(Number(process.env.FUZZ_SEED ?? 7));
    const texts = [
      "", ")]}'", ")]}'\n\n123\n[[\"wrb.fr\",\"hNvQHb\",null]]", "{", "[]", "null", "[null]",
      "[{}]", "[{\"mapping\":null}]", "[{\"chat_messages\":[null]}]", "<CodeBlock", "<Cite",
      "<box>", "```", "\u0000",
    ];

    for (let round = 0; round < 200; round++) {
      texts.push(JSON.stringify(garbage(random)) ?? "");
      texts.push(`)]}'\n\n42\n${JSON.stringify([["wrb.fr", "hNvQHb", JSON.stringify(garbage(random))]])}`);
    }

    for (const text of texts) {
      for (const [name, convert] of ON_TEXT) {
        expectNoCrash(name, text, () => convert(text, garbage(random)));
      }
    }
  });
});

/*
 * The ChatGPT reply path lives in content.ts: a real conversation
 * (tests/fixtures/chatgpt-japan-trip.json) with parts of it broken
 * at random, through the content script as the popup asks for it.
 */
describe("ChatGPT's answer broken at random, through the content script", () => {
  const fixture = JSON.parse(readFileSync("tests/fixtures/chatgpt-japan-trip.json", "utf8"));

  function mutate(value: unknown, random: () => number): unknown {
    if (random() < 0.04) {
      return garbage(random, 3);
    }

    if (Array.isArray(value)) {
      return value.map((item) => mutate(item, random));
    }

    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, mutate(item, random)]),
      );
    }

    return value;
  }

  // FUZZ_ROUNDS=2000 FUZZ_SEED=<n> for a longer hunt
  it("answers every one with messages or a plain error", { timeout: 600_000 }, async () => {
    const random = makeRandom(Number(process.env.FUZZ_SEED ?? 2026));
    const rounds = Number(process.env.FUZZ_ROUNDS ?? 60);
    let page: unknown = fixture.page;

    vi.spyOn(window, "postMessage").mockImplementation((message: any) => {
      const answer = (data: Record<string, unknown>) => {
        const event = new Event("message");

        Object.defineProperties(event, {
          data: { value: { source: "AIExporter", ...data } },
          source: { value: window },
        });
        setTimeout(() => window.dispatchEvent(event), 0);
      };

      if (message?.type === "AIExporter_API_REQUEST") {
        answer({ type: "AIExporter_API_RESPONSE", requestId: message.requestId, data: page });
      } else if (message?.type === "AIExporter_FILE_DOWNLOAD_REQUEST") {
        answer({
          type: "AIExporter_FILE_DOWNLOAD_RESPONSE",
          requestId: message.requestId,
          imageFile: { base64: PNG_BASE64, fileName: "a.png", mimeType: "image/png", sizeBytes: PNG_BYTES.length },
        });
      }
    });

    const script = await loadContentScript();
    const ready = new Event("message");

    Object.defineProperties(ready, {
      data: { value: { source: "AIExporter", type: "BRIDGE_READY" } },
      source: { value: window },
    });
    window.dispatchEvent(ready);

    const errors = new Set<string>();

    for (let round = 0; round < rounds; round++) {
      page = round === 0 ? fixture.page : mutate(structuredClone(fixture.page), random);

      const response = await script.send({ type: "LOAD_CONVERSATION", downloadImagesLocally: round % 2 === 0 });

      if (response?.success) {
        expect(Array.isArray(response.data.messages), `round ${round}`).toBe(true);
      } else {
        expect(typeof response?.error, `round ${round}`).toBe("string");
        errors.add(response.error);
      }
    }

    const crashes = [...errors].filter((error) => CRASH_RE.test(error));

    expect(crashes, crashes.join("\n")).toEqual([]);
  });
});
