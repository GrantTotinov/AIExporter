/*
 * =========================================================
 * AI Exporter - content.ts
 * =========================================================
 *
 * The content script:
 *
 * 1. Injects pageBridge.js into ChatGPT's MAIN world.
 * 2. Requests conversation pages from the bridge.
 * 3. Paginates backwards through the ChatGPT conversation API.
 * 4. Converts API messages into the format expected by popup.ts.
 *
 * On claude.ai it instead fetches the conversation straight
 * from claude.ai's own API (see LOAD CLAUDE CONVERSATION
 * below): that API authenticates with the session cookie,
 * which this script's same-origin requests send as well, so
 * no page bridge is needed there. gemini.google.com works the
 * same way (see LOAD GEMINI CONVERSATION below), and so do
 * chat.deepseek.com, grok.com and www.perplexity.ai (see LOAD
 * DEEPSEEK, GROK AND PERPLEXITY CONVERSATIONS below).
 *
 * No DOM scrolling is used.
 * No conversation credentials are stored by this file.
 */

/*
 * The only imports this file has. claude-conversation.ts and
 * gemini-conversation.ts are imported by nothing else, so
 * Rollup inlines them into content.js rather than emitting an
 * `import` (see the note below and at the top of
 * claude-conversation.ts).
 */
import {
  buildClaudeConversationListPath,
  buildClaudeConversationPath,
  convertClaudeMessages,
  parseClaudeConversationList,
  getClaudeChatOrganizationIds,
  getClaudeConversationId,
  getClaudeOrganizationIdFromCookie,
  resolveClaudeActiveBranch,
  type ClaudeConversation,
  type ClaudeImage,
} from "./claude-conversation.ts";
import {
  buildGeminiListRequest,
  buildGeminiReadRequest,
  convertGeminiTurns,
  getGeminiAccountPrefix,
  getGeminiConversationId,
  isGeminiImageUrl,
  parseGeminiConversationList,
  parseGeminiTurnsPage,
  readGeminiPageTokens,
  type GeminiImage,
  type GeminiPageTokens,
} from "./gemini-conversation.ts";
import {
  MAX_ATTACHMENT_BYTES,
  bytesToBase64,
  fetchAttachment,
  uniqueAttachmentName,
  type FetchedAttachment,
} from "./attachment-fetcher.ts";
import {
  parseChatGptConversationList,
  parseChatGptProjectList,
  type ConversationListPage,
  type ConversationSummary,
} from "./conversation-list.ts";
import {
  chatGptModel,
  chatGptThinking,
  chatGptTurn,
  convertChatGptCitations,
} from "./chatgpt-reply.ts";
import {
  messageMetadata,
  timeFromIso,
  timeFromSeconds,
} from "./message-metadata.ts";
import {
  buildDeepSeekHistoryPath,
  buildDeepSeekListPath,
  convertDeepSeekConversation,
  deepSeekHeaders,
  getDeepSeekConversationId,
  parseDeepSeekSessionList,
  readDeepSeekToken,
  unwrapDeepSeekResponse,
  type DeepSeekListCursor,
} from "./deepseek-conversation.ts";
import {
  buildGrokListPath,
  buildGrokLoadPath,
  buildGrokNodesPath,
  convertGrokResponses,
  getGrokActiveResponseId,
  getGrokConversationId,
  parseGrokConversationList,
  parseGrokResponseNodes,
  parseGrokResponses,
} from "./grok-conversation.ts";
import {
  PERPLEXITY_HEADERS,
  buildPerplexityListRequest,
  buildPerplexityThreadPath,
  convertPerplexityEntries,
  getPerplexityThreadSlug,
  parsePerplexityThread,
  parsePerplexityThreadList,
} from "./perplexity-conversation.ts";
import {
  ReplySources,
  replyExtras,
  type ReplySource,
} from "./reply-sources.ts";
import { record, type SiteConversationPage } from "./site-json.ts";
import {
  KIMI_LIST_PATH,
  KIMI_MESSAGES_PATH,
  convertKimiMessages,
  getKimiConversationId,
  kimiHeaders,
  kimiListBody,
  kimiMessagesBody,
  parseKimiConversationList,
  parseKimiMessagesPage,
  readKimiToken,
} from "./kimi-conversation.ts";
import {
  DOUBAO_HEADERS,
  DOUBAO_LIST_PATH,
  DOUBAO_MESSAGES_PATH,
  convertDoubaoMessages,
  doubaoListBody,
  doubaoMessagesBody,
  doubaoQuery,
  getDoubaoConversationId,
  parseDoubaoConversationList,
  parseDoubaoMessagesPage,
} from "./doubao-conversation.ts";
import {
  QWEN_HEADERS,
  buildQwenChatPath,
  buildQwenListPath,
  buildZaiBatchPath,
  buildZaiChatPath,
  buildZaiListPath,
  convertQwenChat,
  convertZaiChat,
  getQwenConversationId,
  parseQwenConversationList,
  parseZaiConversationList,
  zaiMessageIds,
} from "./qwen-conversation.ts";
import {
  convertQianwenTurns,
  getQianwenConversationId,
  parseQianwenConversationList,
  parseQianwenTurnsPage,
  qianwenHeaders,
  qianwenListBody,
  qianwenTurnsQuery,
  qianwenUrl,
  qianwenVersion,
  unwrapQianwen,
  type QianwenClient,
} from "./qianwen-conversation.ts";
import {
  YUANBAO_DETAIL_PATH,
  YUANBAO_LIST_PATH,
  convertYuanbaoConversation,
  getYuanbaoAgentId,
  getYuanbaoConversation,
  getYuanbaoConversationId,
  parseYuanbaoConversationList,
  parseYuanbaoDetailPage,
  unwrapYuanbao,
  yuanbaoDetailBody,
  yuanbaoListBody,
} from "./yuanbao-conversation.ts";
import {
  buildCopilotHistoryPath,
  buildCopilotListPath,
  convertCopilotHistory,
  getCopilotConversationId,
  parseCopilotConversationList,
  readCopilotToken,
} from "./copilot-conversation.ts";
import { readDomConversation, type DomSite } from "./dom-conversation.ts";

/*
 * ---------------------------------------------------------
 * MINIMAL LOCAL TRANSLATIONS
 * ---------------------------------------------------------
 *
 * Content scripts can't use `import` at runtime (Chrome/
 * Firefox both parse them as plain classic scripts, not ES
 * modules), so this can't pull in the shared src/i18n.ts
 * module the way popup.ts/options.ts do - doing so would
 * force Rollup to split it into a separate chunk that
 * content.js would then try to `import`, which fails outside
 * a module context. This keeps its own tiny, self-contained
 * copy of just the handful of strings the export success
 * overlay (further below) needs, translated the same way as
 * everything in src/locales/*.json.
 */
const CONTENT_LOCALES = [
  "en",
  "es",
  "fr",
  "de",
  "ru",
  "zh",
  "ja",
  "ko",
  "hi",
  "pt",
  "id",
  "tr",
  "it",
] as const;
type ContentLocale = (typeof CONTENT_LOCALES)[number];

const CONTENT_STRINGS: Record<ContentLocale, Record<string, string>> = {
  en: {
    title: "Export complete",
    subtitle: "Your chat has been saved.",
    freeTitle: "Free for everyone",
    freeText:
      "No ads, no account, no tracking. AI Exporter is built by one independent developer — a review or a coffee helps keep it free and improving.",
    review: "Leave a review",
    coffee: "Buy me a coffee",
    feedbackTitle: "Questions, ideas or a problem?",
    feedbackText: "Write to me directly — I read every message.",
    writeToMe: "Write to me",
    copyEmail: "Copy email address",
    copied: "Copied",
    github: "or report it on GitHub",
    close: "Close",
    emailSubject: "AI Exporter feedback",
    emailPlaceholder: "Write your message here:",
  },
  es: {
    title: "Exportación completada",
    subtitle: "Tu chat se ha guardado.",
    freeTitle: "Gratis para todos",
    freeText:
      "Sin anuncios, sin cuenta y sin rastreo. AI Exporter lo desarrolla una sola persona: una reseña o un café ayudan a que siga siendo gratis y mejorando.",
    review: "Dejar una reseña",
    coffee: "Invítame a un café",
    feedbackTitle: "¿Preguntas, ideas o algún problema?",
    feedbackText: "Escríbeme directamente; leo todos los mensajes.",
    writeToMe: "Escríbeme",
    copyEmail: "Copiar dirección de correo",
    copied: "Copiada",
    github: "o infórmalo en GitHub",
    close: "Cerrar",
    emailSubject: "Comentarios sobre AI Exporter",
    emailPlaceholder: "Escribe tu mensaje aquí:",
  },
  fr: {
    title: "Export terminé",
    subtitle: "Votre conversation a été enregistrée.",
    freeTitle: "Gratuit pour tous",
    freeText:
      "Pas de publicité, pas de compte, pas de pistage. AI Exporter est développé par une seule personne : un avis ou un café l'aide à rester gratuit et à s'améliorer.",
    review: "Laisser un avis",
    coffee: "M'offrir un café",
    feedbackTitle: "Une question, une idée ou un problème ?",
    feedbackText: "Écrivez-moi directement, je lis tous les messages.",
    writeToMe: "M'écrire",
    copyEmail: "Copier l'adresse e-mail",
    copied: "Copiée",
    github: "ou signalez-le sur GitHub",
    close: "Fermer",
    emailSubject: "Avis sur AI Exporter",
    emailPlaceholder: "Écrivez votre message ici :",
  },
  de: {
    title: "Export abgeschlossen",
    subtitle: "Dein Chat wurde gespeichert.",
    freeTitle: "Kostenlos für alle",
    freeText:
      "Keine Werbung, kein Konto, kein Tracking. AI Exporter wird von einer einzelnen Person entwickelt — eine Bewertung oder ein Kaffee hilft, es kostenlos zu halten und weiter zu verbessern.",
    review: "Bewertung schreiben",
    coffee: "Spendiere mir einen Kaffee",
    feedbackTitle: "Fragen, Ideen oder ein Problem?",
    feedbackText: "Schreib mir direkt — ich lese jede Nachricht.",
    writeToMe: "Schreib mir",
    copyEmail: "E-Mail-Adresse kopieren",
    copied: "Kopiert",
    github: "oder melde es auf GitHub",
    close: "Schließen",
    emailSubject: "Feedback zu AI Exporter",
    emailPlaceholder: "Schreib deine Nachricht hier:",
  },
  ru: {
    title: "Экспорт завершён",
    subtitle: "Ваш чат сохранён.",
    freeTitle: "Бесплатно для всех",
    freeText:
      "Без рекламы, без регистрации и без слежки. AI Exporter создаёт один независимый разработчик — отзыв или чашка кофе помогают ему оставаться бесплатным и становиться лучше.",
    review: "Оставить отзыв",
    coffee: "Угостить кофе",
    feedbackTitle: "Вопросы, идеи или что-то не работает?",
    feedbackText: "Напишите мне напрямую — я читаю каждое сообщение.",
    writeToMe: "Написать мне",
    copyEmail: "Скопировать адрес",
    copied: "Скопировано",
    github: "или сообщите на GitHub",
    close: "Закрыть",
    emailSubject: "Отзыв об AI Exporter",
    emailPlaceholder: "Напишите ваше сообщение здесь:",
  },
  zh: {
    title: "导出完成",
    subtitle: "您的对话已保存。",
    freeTitle: "完全免费",
    freeText:
      "无广告、无需账号、无跟踪。AI Exporter 由一名独立开发者打造——留个评价或请杯咖啡，都能帮助它保持免费并持续改进。",
    review: "留下评价",
    coffee: "请我喝咖啡",
    feedbackTitle: "有问题、想法或遇到故障？",
    feedbackText: "直接给我写信——每条消息我都会阅读。",
    writeToMe: "给我写信",
    copyEmail: "复制邮箱地址",
    copied: "已复制",
    github: "或在 GitHub 上反馈",
    close: "关闭",
    emailSubject: "AI Exporter 反馈",
    emailPlaceholder: "请在此输入您的消息：",
  },
  ja: {
    title: "エクスポート完了",
    subtitle: "チャットを保存しました。",
    freeTitle: "誰でも無料",
    freeText:
      "広告なし、アカウント不要、トラッキングなし。AI Exporter は個人開発者がひとりで作っています。レビューやコーヒーの支援が、無料のまま改良を続ける力になります。",
    review: "レビューを書く",
    coffee: "コーヒーをおごる",
    feedbackTitle: "質問、アイデア、不具合はありますか？",
    feedbackText: "直接ご連絡ください。すべてのメッセージに目を通しています。",
    writeToMe: "メールを書く",
    copyEmail: "メールアドレスをコピー",
    copied: "コピーしました",
    github: "または GitHub で報告",
    close: "閉じる",
    emailSubject: "AI Exporter へのフィードバック",
    emailPlaceholder: "ここにメッセージを書いてください：",
  },
  ko: {
    title: "내보내기 완료",
    subtitle: "채팅이 저장되었습니다.",
    freeTitle: "모두에게 무료",
    freeText:
      "광고도, 계정도, 추적도 없습니다. AI Exporter는 독립 개발자 한 명이 만듭니다. 리뷰나 커피 한 잔이 무료로 유지하고 계속 개선하는 데 도움이 됩니다.",
    review: "리뷰 남기기",
    coffee: "커피 사주기",
    feedbackTitle: "질문, 아이디어 또는 문제가 있나요?",
    feedbackText: "직접 연락해 주세요. 모든 메시지를 읽습니다.",
    writeToMe: "메일 보내기",
    copyEmail: "이메일 주소 복사",
    copied: "복사됨",
    github: "또는 GitHub에 제보",
    close: "닫기",
    emailSubject: "AI Exporter 피드백",
    emailPlaceholder: "여기에 메시지를 작성하세요:",
  },
  hi: {
    title: "एक्सपोर्ट पूरा हुआ",
    subtitle: "आपकी चैट सेव हो गई है।",
    freeTitle: "सबके लिए मुफ़्त",
    freeText:
      "न विज्ञापन, न खाता, न ट्रैकिंग। AI Exporter को एक स्वतंत्र डेवलपर ने बनाया है - एक रिव्यू या एक कॉफ़ी इसे मुफ़्त रखने और बेहतर बनाने में मदद करती है।",
    review: "रिव्यू लिखें",
    coffee: "मुझे एक कॉफ़ी पिलाएँ",
    feedbackTitle: "सवाल, सुझाव या कोई समस्या?",
    feedbackText: "मुझे सीधे लिखें - हर संदेश पढ़ा जाता है।",
    writeToMe: "मुझे लिखें",
    copyEmail: "ईमेल पता कॉपी करें",
    copied: "कॉपी हो गया",
    github: "या GitHub पर रिपोर्ट करें",
    close: "बंद करें",
    emailSubject: "AI Exporter प्रतिक्रिया",
    emailPlaceholder: "अपना संदेश यहाँ लिखें:",
  },
  pt: {
    title: "Exportação concluída",
    subtitle: "Sua conversa foi salva.",
    freeTitle: "Grátis para todos",
    freeText:
      "Sem anúncios, sem conta e sem rastreamento. O AI Exporter é feito por uma única pessoa — uma avaliação ou um café ajudam a mantê-lo gratuito e melhorando.",
    review: "Deixar uma avaliação",
    coffee: "Me pague um café",
    feedbackTitle: "Dúvidas, ideias ou algum problema?",
    feedbackText: "Escreva direto para mim — leio todas as mensagens.",
    writeToMe: "Escrever para mim",
    copyEmail: "Copiar endereço de e-mail",
    copied: "Copiado",
    github: "ou relate no GitHub",
    close: "Fechar",
    emailSubject: "Feedback sobre o AI Exporter",
    emailPlaceholder: "Escreva sua mensagem aqui:",
  },
  id: {
    title: "Ekspor selesai",
    subtitle: "Obrolan Anda telah disimpan.",
    freeTitle: "Gratis untuk semua",
    freeText:
      "Tanpa iklan, tanpa akun, tanpa pelacakan. AI Exporter dibuat oleh satu developer independen — ulasan atau traktiran kopi membantunya tetap gratis dan terus berkembang.",
    review: "Tulis ulasan",
    coffee: "Traktir saya kopi",
    feedbackTitle: "Ada pertanyaan, ide, atau masalah?",
    feedbackText: "Tulis langsung kepada saya — saya membaca setiap pesan.",
    writeToMe: "Tulis kepada saya",
    copyEmail: "Salin alamat email",
    copied: "Disalin",
    github: "atau laporkan di GitHub",
    close: "Tutup",
    emailSubject: "Masukan untuk AI Exporter",
    emailPlaceholder: "Tulis pesan Anda di sini:",
  },
  tr: {
    title: "Dışa aktarma tamamlandı",
    subtitle: "Sohbetiniz kaydedildi.",
    freeTitle: "Herkes için ücretsiz",
    freeText:
      "Reklam yok, hesap yok, takip yok. AI Exporter'ı bağımsız tek bir geliştirici yapıyor — bir değerlendirme veya bir kahve, ücretsiz kalmasına ve gelişmesine yardımcı olur.",
    review: "Değerlendirme yaz",
    coffee: "Bana bir kahve ısmarla",
    feedbackTitle: "Sorunuz, fikriniz veya bir sorun mu var?",
    feedbackText: "Bana doğrudan yazın — her mesajı okuyorum.",
    writeToMe: "Bana yazın",
    copyEmail: "E-posta adresini kopyala",
    copied: "Kopyalandı",
    github: "veya GitHub'da bildirin",
    close: "Kapat",
    emailSubject: "AI Exporter geri bildirimi",
    emailPlaceholder: "Mesajınızı buraya yazın:",
  },
  it: {
    title: "Esportazione completata",
    subtitle: "La tua chat è stata salvata.",
    freeTitle: "Gratis per tutti",
    freeText:
      "Niente pubblicità, niente account, niente tracciamento. AI Exporter è creato da una sola persona — una recensione o un caffè aiutano a mantenerlo gratuito e a migliorarlo.",
    review: "Lascia una recensione",
    coffee: "Offrimi un caffè",
    feedbackTitle: "Domande, idee o un problema?",
    feedbackText: "Scrivimi direttamente — leggo ogni messaggio.",
    writeToMe: "Scrivimi",
    copyEmail: "Copia l'indirizzo e-mail",
    copied: "Copiato",
    github: "oppure segnalalo su GitHub",
    close: "Chiudi",
    emailSubject: "Feedback su AI Exporter",
    emailPlaceholder: "Scrivi qui il tuo messaggio:",
  },
};

let contentLocale: ContentLocale = "en";

function isContentLocale(value: string): value is ContentLocale {
  return (CONTENT_LOCALES as readonly string[]).includes(value);
}

function detectBrowserLocale(): ContentLocale {
  const candidates: string[] = [];

  try {
    const uiLanguage = chrome?.i18n?.getUILanguage?.();

    if (uiLanguage) {
      candidates.push(uiLanguage);
    }
  } catch {
    /* chrome.i18n unavailable - ignore */
  }

  candidates.push(navigator.language, ...(navigator.languages ?? []));

  for (const candidate of candidates) {
    if (!candidate) continue;

    const short = candidate.slice(0, 2).toLowerCase();

    if (isContentLocale(short)) {
      return short;
    }
  }

  return "en";
}

/*
 * Mirrors Settings["language"] from settings.ts without
 * importing it (same reason as above - keeps this file
 * import-free). Reads the raw stored value directly.
 */
async function initContentI18n(): Promise<void> {
  const stored = await chrome.storage.sync.get({ language: "auto" });
  const preference = String(stored.language ?? "auto");

  contentLocale =
    preference === "auto"
      ? detectBrowserLocale()
      : isContentLocale(preference)
        ? preference
        : "en";
}

function ct(key: string): string {
  return (
    CONTENT_STRINGS[contentLocale]?.[key] ?? CONTENT_STRINGS.en[key] ?? key
  );
}

/*
 * Kicked off once at load time rather than per-overlay - by
 * the time an export finishes (at minimum a few seconds of
 * conversation loading plus a download/GitHub save), this has
 * long since resolved.
 */
void initContentI18n();

const devLog = (...args: unknown[]): void => {
  if (import.meta.env.DEV) {
    console.log(...args);
  }
};

const devWarn = (...args: unknown[]): void => {
  if (import.meta.env.DEV) {
    console.warn(...args);
  }
};

const devError = (...args: unknown[]): void => {
  if (import.meta.env.DEV) {
    console.error(...args);
  }
};

/*
 * ---------------------------------------------------------
 * PAGE BRIDGE INJECTION
 * ---------------------------------------------------------
 *
 * ChatGPT only - the other sites are loaded without the bridge
 * (see the top of this file).
 */

const IS_CLAUDE_SITE = window.location.hostname === "claude.ai";
const IS_GEMINI_SITE = window.location.hostname === "gemini.google.com";
const IS_DEEPSEEK_SITE = window.location.hostname === "chat.deepseek.com";
const IS_GROK_SITE = window.location.hostname === "grok.com";
const IS_PERPLEXITY_SITE = /^(?:www\.)?perplexity\.ai$/.test(
  window.location.hostname,
);

/*
 * The sites added in 2.4 (see LOAD THE SITES ADDED IN 2.4 below),
 * and Google AI Mode and Gemini Enterprise, which get this script
 * only when the person opens AI Exporter on them (ON_DEMAND_SITES in
 * chat-sites.ts).
 */
type NewSite =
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

const NEW_SITE_HOSTS: Record<string, NewSite> = {
  "copilot.microsoft.com": "copilot",
  "chat.mistral.ai": "mistral",
  "www.meta.ai": "meta",
  "www.kimi.com": "kimi",
  "www.kimi.ai": "kimi",
  "www.doubao.com": "doubao",
  "chat.qwen.ai": "qwen",
  "www.qianwen.com": "qianwen",
  "yuanbao.tencent.com": "yuanbao",
  "chat.z.ai": "zai",
  "enterprise.gemini.google.com": "geminienterprise",
};

/* Google Search, on each country's domain too - as in chat-sites.ts */
const GOOGLE_SEARCH_HOST = /^www\.google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/;

const NEW_SITE: NewSite | null =
  NEW_SITE_HOSTS[window.location.hostname] ??
  (GOOGLE_SEARCH_HOST.test(window.location.hostname) ? "aimode" : null);

const IS_CHATGPT_SITE =
  !IS_CLAUDE_SITE &&
  !IS_GEMINI_SITE &&
  !IS_DEEPSEEK_SITE &&
  !IS_GROK_SITE &&
  !IS_PERPLEXITY_SITE &&
  NEW_SITE === null;

function injectPageBridge(): void {
  if (document.documentElement.dataset.aiExporterBridgeInjected === "true") {
    return;
  }

  const script = document.createElement("script");

  script.src = chrome.runtime.getURL("pageBridge.js");

  script.dataset.aiExporter = "page-bridge";

  script.onload = () => {
    script.remove();

    devLog("AI Exporter: page bridge injected");
  };

  script.onerror = () => {
    devError("AI Exporter: failed to inject page bridge");
  };

  (document.head || document.documentElement).appendChild(script);

  document.documentElement.dataset.aiExporterBridgeInjected = "true";
}

if (IS_CHATGPT_SITE) {
  injectPageBridge();
}

/*
 * ---------------------------------------------------------
 * EXPORT MESSAGE TYPE
 * ---------------------------------------------------------
 */

interface Message {
  id: string;
  role: "user" | "assistant";
  /* A reply's citations are notes (see reply-sources.ts). */
  content: string;
  order: number;
  imagePaths?: string[];
  /* The reasoning a reply's model showed before answering */
  thinking?: string;
  /* The web pages a reply cites, numbered as its notes are */
  sources?: ReplySource[];
  /* When it was sent, in milliseconds since the epoch (see message-metadata.ts) */
  time?: number;
  /* The AI model that wrote a reply, when the site names it */
  model?: string;
}

/*
 * What a site parser's message carries besides its parts, copied
 * into the export's message - each only when there is one.
 */
function messageExtras(
  message: Pick<Message, "thinking" | "sources" | "time" | "model">,
): Pick<Message, "thinking" | "sources" | "time" | "model"> {
  return {
    ...(message.thinking ? { thinking: message.thinking } : {}),
    ...(message.sources ? { sources: message.sources } : {}),
    ...messageMetadata(message.time, message.model),
  };
}

interface ExportImageFile {
  path: string;
  mimeType: string;
  base64: string;
  sizeBytes: number;
}

interface ConversationLoadResult {
  messages: Message[];
  images: ExportImageFile[];
}

/*
 * ---------------------------------------------------------
 * CHATGPT API TYPES
 * ---------------------------------------------------------
 */

interface ApiMessage {
  id?: string;

  message?: ApiMessage | null;

  parent?: string | null;

  parent_message_id?: string | null;

  parent_id?: string | null;

  children?: string[];

  author?: {
    role?: string;
  };

  create_time?: number | null;

  content?: {
    content_type?: string;
    parts?: unknown[];
  };

  status?: string;

  end_turn?: boolean | null;

  recipient?: string | null;

  channel?: string | null;

  metadata?: {
    is_visually_hidden_from_conversation?: boolean;
    parent_id?: string | null;
    parent_message_id?: string | null;
    request_id?: string | null;
    turn_exchange_id?: string | null;
    [key: string]: unknown;
  };
}

interface ApiImagePart {
  content_type?: string;
  asset_pointer?: string;
  image_url?: unknown;
  url?: unknown;
}

interface ApiImageReference {
  fileId: string;
  scheme: "file-service" | "sediment";
}

interface ApiMappingNode {
  id?: string;
  parent?: string | null;
  children?: string[];
  message?: ApiMessage | null;
}

interface ConversationPage {
  messages?: ApiMessage[];

  mapping?: Record<string, ApiMappingNode>;

  current_node?: string | null;

  page_info?: {
    start_cursor?: string | null;
    end_cursor?: string | null;
    has_previous_page?: boolean;
    has_next_page?: boolean;
  };
}

/*
 * A page, node or message that isn't an object - ChatGPT changing
 * its answer - is left out rather than crashing the export with a
 * "Cannot read properties of null".
 */
function normalizeConversationPage(raw: ConversationPage): ConversationPage {
  const page: ConversationPage = isRecord(raw) ? raw : {};

  if (isRecord(page.mapping)) {
    const messages: ApiMessage[] = [];

    for (const [nodeId, entry] of Object.entries(page.mapping)) {
      if (!isRecord(entry)) {
        continue;
      }

      const node = entry as ApiMappingNode;
      const message = isRecord(node.message) ? (node.message as ApiMessage) : null;

      if (!message) {
        messages.push({
          id: nodeId,
          parent: node.parent,
          children: node.children,
        });
        continue;
      }

      messages.push({
        ...message,
        id: message.id ?? nodeId,
        parent: node.parent ?? message.parent,
        children: node.children ?? message.children,
      });
    }

    return {
      ...page,
      messages,
    };
  }

  const pageMessages = Array.isArray(page.messages)
    ? (page.messages.filter(isRecord) as ApiMessage[])
    : undefined;
  const nestedMessages = pageMessages?.filter(
    (message) => message.message !== null && message.message !== undefined,
  );

  if (!nestedMessages || nestedMessages.length === 0) {
    return { ...page, messages: pageMessages };
  }

  const messages: ApiMessage[] = [];

  for (const rawNode of pageMessages ?? []) {
    const node = rawNode as ApiMappingNode;
    messages.push({
      ...(node.message ?? {}),
      id: node.message?.id ?? node.id ?? rawNode.id,
      parent: node.parent ?? node.message?.parent,
      children: node.children ?? node.message?.children,
    });
  }

  return {
    ...page,
    messages,
  };
}

function getApiMessageParentId(message: ApiMessage): string | null {
  const candidates = [
    message.parent,
    message.parent_message_id,
    message.parent_id,
    message.metadata?.parent_message_id,
    message.metadata?.parent_id,
  ];

  return (
    candidates.find(
      (candidate): candidate is string =>
        typeof candidate === "string" && candidate.length > 0,
    ) ?? null
  );
}

function getTurnExchangeId(message: ApiMessage): string | null {
  const value = message.metadata?.turn_exchange_id;

  return typeof value === "string" && value.length > 0 ? value : null;
}

/*
 * When a message was sent, in seconds: ChatGPT's own number, or an
 * ISO 8601 date (see message-metadata.ts).
 */
function getApiMessageSeconds(message: ApiMessage): number | undefined {
  const value: unknown = message.create_time;

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const time = timeFromIso(value);

  return time === undefined ? undefined : time / 1000;
}

function getApiMessageTime(message: ApiMessage): number {
  return getApiMessageSeconds(message) ?? Number.MAX_SAFE_INTEGER;
}

/*
 * A picture ChatGPT made: image generation answers with a tool
 * message holding the picture (multimodal_text with an
 * image_asset_pointer), filled in when the generation - which runs
 * on its own, after the turn - is done, and often no reply text at
 * all. A tool message can also show the pages of a PDF the person
 * uploaded, as ChatGPT read it ("sediment://<hash>#file_<the PDF's
 * id>#p_0.<hash>.jpg", from a real chat): not a picture ChatGPT made,
 * and asking for that file id gets the PDF, not a picture.
 */
function isImageToolMessage(message: ApiMessage): boolean {
  return (
    message.author?.role === "tool" &&
    !message.metadata?.is_visually_hidden_from_conversation &&
    getApiMessageImageParts(message).some(
      (part) =>
        !(
          typeof part.asset_pointer === "string" &&
          /#file[_-][A-Za-z0-9_-]+#p_\d+\./i.test(part.asset_pointer)
        ),
    )
  );
}

/*
 * A Deep research report. Deep research is an app now (from a real
 * chat): its tool message (api_tool.call_tool) keeps the app's state
 * as a JSON string, metadata.chatgpt_sdk.widget_state, which, once
 * the research is done, holds the report as a whole message,
 * report_message: Markdown with "【56†L144-L152】" citations in its
 * metadata. The report takes the tool message's place, as the reply
 * of its turn; null for any other message.
 */
function deepResearchReport(message: ApiMessage): ApiMessage | null {
  const sdk = message.metadata?.chatgpt_sdk;

  if (
    message.author?.role !== "tool" ||
    !isRecord(sdk) ||
    typeof sdk.widget_state !== "string" ||
    !sdk.widget_state.includes('"report_message"')
  ) {
    return null;
  }

  let report: unknown;

  try {
    report = (JSON.parse(sdk.widget_state) as Record<string, unknown>)
      ?.report_message;
  } catch {
    return null;
  }

  if (
    !isRecord(report) ||
    !isRecord(report.content) ||
    !Array.isArray(report.content.parts)
  ) {
    return null;
  }

  const metadata = isRecord(report.metadata) ? report.metadata : {};

  return {
    ...message,
    author: { role: "assistant" },
    content: { content_type: "text", parts: report.content.parts },
    end_turn: true,
    create_time:
      typeof report.create_time === "number"
        ? report.create_time
        : message.create_time,
    metadata: {
      ...message.metadata,
      chatgpt_sdk: undefined,
      citations: metadata.citations,
      content_references: metadata.content_references,
      resolved_model_slug: metadata.resolved_model_slug,
    },
  };
}

/*
 * The branch on screen: current_node, its parent, and so on up to
 * where the conversation starts - tool messages included - oldest
 * first. Only messages the pages hold are followed, so it stops
 * short (at current_node) when they carry no parent links.
 */
function activeBranch(
  rawById: Map<string, ApiMessage>,
  currentNode: string | null,
): ApiMessage[] {
  const branch: ApiMessage[] = [];
  const seen = new Set<string>();

  for (let id = currentNode; id && !seen.has(id); ) {
    const message = rawById.get(id);

    if (!message) {
      break;
    }

    seen.add(id);
    branch.push(message);
    id = getApiMessageParentId(message);
  }

  return branch.reverse();
}

function resolveActiveMessages(
  rawById: Map<string, ApiMessage>,
  collected: Map<string, ApiMessage>,
  currentNode: string | null,
  downloadImagesLocally: boolean,
  wholeTree: boolean,
): ApiMessage[] {
  const shown = (message: ApiMessage): boolean =>
    isExportableApiMessage(message, downloadImagesLocally) ||
    (downloadImagesLocally && isImageToolMessage(message));

  /*
   * Only the whole tree links every message to its parent, so only
   * there does the walk from current_node reach the start. The pages
   * give a question no parent: the walk stopped at the last question
   * it met, and a chat ending in a question with no answer came out
   * as that one question. Pages are put together by turn below.
   */
  if (wholeTree) {
    const branch = activeBranch(rawById, currentNode).filter(shown);

    if (branch.some((message) => message.author?.role === "user")) {
      return branch;
    }
  }

  const exportable = Array.from(collected.values());
  const turnGroups = new Map<
    string,
    { user?: ApiMessage; assistant?: ApiMessage; pictures: ApiMessage[] }
  >();

  for (const message of [...exportable, ...rawById.values()]) {
    const turnId = getTurnExchangeId(message);

    if (!turnId) {
      continue;
    }

    const group = turnGroups.get(turnId) ?? { pictures: [] };

    if (collected.has(message.id ?? "") && message.author?.role === "user") {
      group.user = message;
    } else if (collected.has(message.id ?? "") && message.author?.role === "assistant") {
      group.assistant = message;
    } else if (
      downloadImagesLocally &&
      isImageToolMessage(message) &&
      !group.pictures.includes(message)
    ) {
      group.pictures.push(message);
    }

    turnGroups.set(turnId, group);
  }

  // A turn whose answer is only a picture - or none yet - still has
  // its question, and one whose question can't be shown (only a
  // picture, with pictures left out) still has its answer.
  const groupedTurns = Array.from(turnGroups.values()).filter(
    (turn) => turn.user || turn.assistant,
  );

  if (groupedTurns.some((turn) => turn.assistant)) {
    const turnTime = (turn: (typeof groupedTurns)[number]): number => {
      const message = turn.assistant ?? turn.pictures[0] ?? turn.user;

      return message ? getApiMessageTime(message) : Number.MAX_SAFE_INTEGER;
    };

    groupedTurns.sort((a, b) => turnTime(a) - turnTime(b));

    return groupedTurns.flatMap(({ user, assistant, pictures }) => [
      ...(user ? [user] : []),
      ...(assistant ? [assistant] : []),
      ...pictures.sort((a, b) => getApiMessageTime(a) - getApiMessageTime(b)),
    ]);
  }

  const users = exportable
    .filter((message) => message.author?.role === "user")
    .sort((a, b) => getApiMessageTime(a) - getApiMessageTime(b));
  const assistants = exportable
    .filter((message) => message.author?.role === "assistant")
    .sort((a, b) => getApiMessageTime(a) - getApiMessageTime(b));

  const assistantsByParent = new Map<string, ApiMessage[]>();

  for (const message of exportable) {
    if (message.author?.role !== "assistant") {
      continue;
    }

    const parentId = getApiMessageParentId(message);

    if (!parentId) {
      continue;
    }

    const assistants = assistantsByParent.get(parentId) ?? [];
    assistants.push(message);
    assistantsByParent.set(parentId, assistants);
  }

  const currentAssistant = currentNode ? rawById.get(currentNode) : undefined;
  const currentUserId = currentAssistant
    ? getApiMessageParentId(currentAssistant)
    : null;
  const usedAssistants = new Set<string>();
  const turns: Array<{
    user: ApiMessage;
    assistant?: ApiMessage;
    order: number;
  }> = [];

  /*
   * `assistants` is sorted by time. Rather than re-scanning
   * it from the start for every user (O(users * assistants)),
   * walk it once with a forward-only pointer: since users are
   * also processed in time order, any assistant the pointer
   * has already passed can never match a later user either.
   */
  let assistantPointer = 0;

  for (const [userIndex, user] of users.entries()) {
    if (!user.id) {
      continue;
    }

    const userTime = getApiMessageTime(user);

    const candidates = assistantsByParent.get(user.id) ?? [];
    const mappedAssistant =
      user.id === currentUserId
        ? currentAssistant
        : candidates.sort(
            (a, b) => getApiMessageTime(b) - getApiMessageTime(a),
          )[0];
    const nextUserTime =
      users[userIndex + 1] === undefined
        ? Number.POSITIVE_INFINITY
        : getApiMessageTime(users[userIndex + 1]);

    /*
     * Advance the pointer past any assistant strictly
     * earlier than this user - those can never be chosen
     * for this or any later user.
     */
    while (
      assistantPointer < assistants.length &&
      getApiMessageTime(assistants[assistantPointer]) < userTime
    ) {
      assistantPointer++;
    }

    let chronologicalAssistant: ApiMessage | undefined;
    let nearestAssistant: ApiMessage | undefined;

    for (let i = assistantPointer; i < assistants.length; i++) {
      const assistant = assistants[i];

      if (!assistant.id || usedAssistants.has(assistant.id)) {
        continue;
      }

      const assistantTime = getApiMessageTime(assistant);

      if (nearestAssistant === undefined) {
        nearestAssistant = assistant;
      }

      if (assistantTime < nextUserTime) {
        chronologicalAssistant = assistant;
      }

      /*
       * Once we've found both the in-window match and the
       * nearest fallback, or moved past the window, further
       * scanning can't improve either answer.
       */
      if (
        chronologicalAssistant !== undefined ||
        assistantTime >= nextUserTime
      ) {
        break;
      }
    }

    const assistant =
      mappedAssistant ?? chronologicalAssistant ?? nearestAssistant;

    const selectedAssistant =
      assistant &&
      assistant.id &&
      !usedAssistants.has(assistant.id) &&
      isExportableApiMessage(assistant, downloadImagesLocally)
        ? assistant
        : undefined;

    if (selectedAssistant?.id) {
      usedAssistants.add(selectedAssistant.id);
    }

    turns.push({
      user,
      assistant: selectedAssistant,
      order: selectedAssistant
        ? getApiMessageTime(selectedAssistant)
        : getApiMessageTime(user),
    });
  }

  turns.sort((a, b) => a.order - b.order);

  return turns.flatMap(({ user, assistant }) =>
    assistant ? [user, assistant] : [user],
  );
}

function mergeApiMessages(
  existing: ApiMessage | undefined,
  incoming: ApiMessage,
): ApiMessage {
  if (!existing) {
    return incoming;
  }

  return {
    ...existing,
    ...incoming,
    metadata: {
      ...existing.metadata,
      ...incoming.metadata,
    },
    children: incoming.children ?? existing.children,
  };
}

function isExportableApiMessage(
  message: ApiMessage,
  downloadImagesLocally: boolean,
): boolean {
  const role = message.author?.role;

  return (
    (role === "user" || role === "assistant") &&
    !message.metadata?.is_visually_hidden_from_conversation &&
    (role === "user" || message.end_turn === true) &&
    (Boolean(extractApiMessageText(message)) ||
      chatGptUploadedFiles(message).length > 0 ||
      (downloadImagesLocally && getApiMessageImageParts(message).length > 0))
  );
}

/*
 * Files the person uploaded with a message (a PDF, a Word file,
 * pasted text saved as a file...): its metadata.attachments, with
 * the file's id and name. Pictures are left out: they come as image
 * parts of the message too.
 */
function chatGptUploadedFiles(
  message: ApiMessage,
): { id: string; name: string }[] {
  const attachments = message.metadata?.attachments;

  if (message.author?.role !== "user" || !Array.isArray(attachments)) {
    return [];
  }

  return attachments.flatMap((item: unknown) => {
    if (!isRecord(item) || typeof item.name !== "string" || !item.name.trim()) {
      return [];
    }

    const mimeType = typeof item.mime_type === "string" ? item.mime_type : "";

    return mimeType.toLowerCase().startsWith("image/")
      ? []
      : [{ id: typeof item.id === "string" ? item.id : "", name: item.name.trim() }];
  });
}

/*
 * ---------------------------------------------------------
 * CONVERSATION ID
 * ---------------------------------------------------------
 */

function getConversationIdFromUrl(): string | null {
  const match = window.location.pathname.match(/\/c\/([0-9a-f-]{36})(?:\/|$)/i);

  return match?.[1] ?? null;
}

/*
 * ---------------------------------------------------------
 * API MESSAGE TEXT
 * ---------------------------------------------------------
 */

function extractApiMessageText(message: ApiMessage): string {
  const parts = message.content?.parts;

  if (!Array.isArray(parts)) {
    return "";
  }

  return parts
    .filter((part): part is string => typeof part === "string")
    .join("\n")
    .trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getApiMessageImageParts(message: ApiMessage): ApiImagePart[] {
  const parts = message.content?.parts;

  if (!Array.isArray(parts)) {
    return [];
  }

  return parts.filter((part): part is ApiImagePart => {
    if (!isRecord(part)) {
      return false;
    }

    const assetPointer = part.asset_pointer;

    return (
      part.content_type === "image_asset_pointer" ||
      typeof part.image_url === "string" ||
      isRecord(part.image_url) ||
      (typeof part.url === "string" &&
        Boolean(getSafeHostedImageUrl(part.url))) ||
      (typeof assetPointer === "string" &&
        /^(?:file-service|sediment):\/\//i.test(assetPointer))
    );
  });
}

function getSafeHostedImageUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }

  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isChatGptImagePath =
      /^\/backend-api\/estuary\/content$/i.test(url.pathname) ||
      /^\/backend-api\/files\/(?:download\/)?file[-_][a-z0-9_-]+(?:\/download)?$/i.test(
        url.pathname,
      ) ||
      /^\/backend-api\/conversation\/[0-9a-f-]{36}\/attachment\/file[-_][a-z0-9_-]+\/download$/i.test(
        url.pathname,
      );
    const isChatGptHost =
      url.origin === window.location.origin && isChatGptImagePath;
    const isOpenAiFileHost =
      hostname === "oaiusercontent.com" ||
      hostname.endsWith(".oaiusercontent.com") ||
      hostname === "oaistatic.com" ||
      hostname.endsWith(".oaistatic.com");

    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (isChatGptHost || isOpenAiFileHost)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function getImageUrlFromPart(part: ApiImagePart): string | null {
  if (typeof part.image_url === "string") {
    return getSafeHostedImageUrl(part.image_url);
  }

  if (isRecord(part.image_url)) {
    const nestedUrl = getSafeHostedImageUrl(part.image_url.url);

    if (nestedUrl) {
      return nestedUrl;
    }
  }

  return getSafeHostedImageUrl(part.url);
}

function getImageReferenceFromPart(
  part: ApiImagePart,
): ApiImageReference | null {
  const pointer = part.asset_pointer;

  if (typeof pointer !== "string") {
    return null;
  }

  const match = pointer.match(/^(file-service|sediment):\/\/(.+)$/i);

  if (!match) {
    return null;
  }

  const scheme = match[1].toLowerCase() as ApiImageReference["scheme"];
  const referencedIds = match[2].match(/file[-_][A-Za-z0-9_-]+/gi);
  const fileId = referencedIds?.at(-1);

  return fileId
    ? {
        fileId,
        scheme,
      }
    : null;
}

function createRequestLimiter(
  maxConcurrent: number,
): <T>(action: () => Promise<T>) => Promise<T> {
  let activeRequests = 0;
  const queue: Array<() => void> = [];

  return async <T>(action: () => Promise<T>): Promise<T> => {
    if (activeRequests >= maxConcurrent) {
      await new Promise<void>((resolve) => queue.push(resolve));
    }

    activeRequests++;

    try {
      return await action();
    } finally {
      activeRequests--;
      queue.shift()?.();
    }
  };
}

const MAX_TOTAL_IMAGE_BYTES = 20 * 1024 * 1024;

function getImageFileType(
  fileName: string,
  mimeType: string,
): { extension: string; mimeType: string } | null {
  const mimeToExtension: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/bmp": "bmp",
    "image/tiff": "tif",
  };
  const extensionToMime: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    avif: "image/avif",
    heic: "image/heic",
    heif: "image/heif",
    bmp: "image/bmp",
    tif: "image/tiff",
    tiff: "image/tiff",
  };
  const normalizedMimeType = mimeType.split(";", 1)[0].trim().toLowerCase();
  const mimeExtension = mimeToExtension[normalizedMimeType];
  const filenameExtension = fileName
    .match(/\.([a-z0-9]{2,5})$/i)?.[1]
    ?.toLowerCase();

  if (normalizedMimeType.startsWith("image/") && !mimeExtension) {
    return null;
  }

  const extension = mimeExtension ?? filenameExtension;
  const normalizedExtension = extension === "jpeg" ? "jpg" : extension;
  const safeMimeType = normalizedExtension
    ? extensionToMime[normalizedExtension]
    : undefined;

  if (
    !normalizedExtension ||
    !safeMimeType ||
    !extensionToMime[normalizedExtension]
  ) {
    return null;
  }

  return {
    extension: normalizedExtension,
    mimeType: safeMimeType,
  };
}

async function extractApiMessageContent(
  message: ApiMessage,
  conversationId: string,
  downloadImagesLocally: boolean,
  imageFileCache: Map<string, Promise<ExportImageFile>>,
  limitImageRequests: <T>(action: () => Promise<T>) => Promise<T>,
  reserveImageIndex: () => number,
  addDownloadedImageBytes: (sizeBytes: number) => void,
  saveUploadedFile: (file: {
    id: string;
    name: string;
  }) => Promise<ExportImageFile | null>,
): Promise<{
  content: string;
  imagePaths: string[];
  attachmentPaths: string[];
}> {
  // Started before anything is awaited, so the files' names follow
  // the conversation's order (see saveUploadedFile).
  const uploadedFiles = chatGptUploadedFiles(message).map((file) => ({
    name: file.name,
    saved: downloadImagesLocally ? saveUploadedFile(file) : null,
  }));
  const fileLines: string[] = [];
  const attachmentPaths: string[] = [];

  // Awaited only after the image parts have started, which number
  // the pictures in conversation order too.
  const renderUploadedFiles = async (): Promise<void> => {
    for (const file of uploadedFiles) {
      const saved = await file.saved;

      if (saved) {
        attachmentPaths.push(saved.path);
        fileLines.push(
          `[Attachment: ${saved.path.slice("attachments/".length)}](${saved.path})`,
        );
      } else {
        fileLines.push(`[Attachment: ${file.name}]`);
      }
    }
  };

  const parts = message.content?.parts;

  if (!Array.isArray(parts)) {
    await renderUploadedFiles();

    return {
      content: fileLines.join("\n\n"),
      imagePaths: [],
      attachmentPaths,
    };
  }

  let imageNumber = 0;
  const imagePaths: string[] = [];

  const renderedParts = await Promise.all(
    parts.map(async (part): Promise<string> => {
      if (typeof part === "string") {
        return part;
      }

      if (!isRecord(part)) {
        return "";
      }

      const imagePart = part as ApiImagePart;
      const directUrl = getImageUrlFromPart(imagePart);
      const imageReference = getImageReferenceFromPart(imagePart);
      const isImageAttachment =
        imagePart.content_type === "image_asset_pointer" ||
        typeof imagePart.image_url === "string" ||
        isRecord(imagePart.image_url) ||
        Boolean(directUrl) ||
        Boolean(imageReference);

      if (!isImageAttachment) {
        return "";
      }

      // Preserve the original text-only export unless image bundling is enabled.
      if (!downloadImagesLocally) {
        return "";
      }

      imageNumber++;

      if (!directUrl && !imageReference) {
        return "[Image attachment could not be downloaded]";
      }

      const cacheKey = imageReference
        ? `${imageReference.scheme}:${imageReference.fileId}`
        : `url:${directUrl}`;
      let pendingImage = imageFileCache.get(cacheKey);

      if (!pendingImage) {
        const imageIndex = reserveImageIndex();
        pendingImage = limitImageRequests(async () => {
          const downloaded = await fetchImageFile(
            imageReference,
            directUrl,
            conversationId,
          );
          const fileType = getImageFileType(
            downloaded.fileName,
            downloaded.mimeType,
          );

          if (!fileType) {
            throw new Error(
              "The downloaded attachment is not a supported image type.",
            );
          }

          addDownloadedImageBytes(downloaded.sizeBytes);

          return {
            path: `images/image-${String(imageIndex).padStart(3, "0")}.${fileType.extension}`,
            mimeType: fileType.mimeType,
            base64: downloaded.base64,
            sizeBytes: downloaded.sizeBytes,
          };
        });
        imageFileCache.set(cacheKey, pendingImage);
      }

      try {
        const imageFile = await pendingImage;
        imagePaths.push(imageFile.path);

        return `![Image ${imageNumber}](${imageFile.path})`;
      } catch (error) {
        devWarn("AI Exporter: failed to download an uploaded image", error);

        return "[Image attachment could not be downloaded]";
      }
    }),
  );

  await renderUploadedFiles();

  return {
    content: [...fileLines, renderedParts.filter(Boolean).join("\n").trim()]
      .filter(Boolean)
      .join("\n\n"),
    imagePaths: [...new Set(imagePaths)],
    attachmentPaths,
  };
}

/*
 * ---------------------------------------------------------
 * PAGE BRIDGE REQUEST
 * ---------------------------------------------------------
 *
 * content.ts cannot directly access the authenticated
 * ChatGPT fetch context.
 *
 * pageBridge.js runs in ChatGPT's MAIN world and performs
 * the authenticated request.
 *
 * Communication:
 *
 * content.ts
 *     |
 *     | window.postMessage()
 *     v
 *
 * pageBridge.js
 *     |
 *     | authenticated fetch()
 *     v
 *
 * ChatGPT backend
 *
 *     |
 *     | JSON
 *     v
 *
 * pageBridge.js
 *     |
 *     | window.postMessage()
 *     v
 *
 * content.ts
 */

interface BridgeResponse {
  source?: string;
  type?: string;
  requestId?: string;
  data?: unknown;
  imageFile?: {
    base64?: string;
    fileName?: string;
    mimeType?: string;
    sizeBytes?: number;
  };
  error?: string;
}

/*
 * A page asked for again while ChatGPT (429) or the bridge's own
 * limit holds requests back: a very long chat read 10 turns at a
 * time (see page-bridge.ts) takes many more requests. The test
 * and waits are bulk-export.ts' isRateLimited and
 * RATE_LIMIT_DELAYS_MS; importing them would make content.js
 * share a chunk, which a content script can't load.
 */
const PAGE_RATE_LIMIT_WAITS_MS = [15_000, 30_000, 60_000];

async function fetchConversationPage(
  conversationId: string,
  cursor: string | null,
): Promise<ConversationPage> {
  for (let attempt = 0; ; attempt++) {
    try {
      const data = await sendBridgeApiRequest({
        type: "AIExporter_API_REQUEST",
        conversationId,
        cursor,
      });

      return normalizeConversationPage(data as ConversationPage);
    } catch (error) {
      const wait = PAGE_RATE_LIMIT_WAITS_MS[attempt];
      const message = error instanceof Error ? error.message : String(error);

      if (wait === undefined || !/\b429\b|\btoo many\b/i.test(message)) {
        throw error;
      }

      await new Promise((resolve) => window.setTimeout(resolve, wait));
    }
  }
}

/*
 * A page of one of ChatGPT's conversation lists (see LIST
 * CONVERSATIONS below): the sidebar's chats or the archived ones,
 * by offset, or the projects or a project's chats, by cursor.
 */
function fetchChatGptList(request: {
  list: "chats" | "archived" | "projects" | "project";
  limit: number;
  offset?: number;
  cursor?: string | null;
  projectId?: string;
}): Promise<unknown> {
  return sendBridgeApiRequest({
    type: "AIExporter_LIST_REQUEST",
    offset: 0,
    ...request,
  });
}

/*
 * An API request made by the page bridge, which holds ChatGPT's
 * authentication, answered with the response's JSON.
 */
function sendBridgeApiRequest(
  payload: Record<string, unknown>,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();

    let finished = false;
    let timeoutId: number | undefined;

    const cleanup = (): void => {
      window.removeEventListener("message", handleMessage);

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };

    const finishError = (error: Error): void => {
      if (finished) {
        return;
      }

      finished = true;
      cleanup();
      reject(error);
    };

    const handleMessage = (event: MessageEvent<BridgeResponse>): void => {
      if (event.source !== window) {
        return;
      }

      const data = event.data;

      if (!data || data.source !== "AIExporter") {
        return;
      }

      if (data.requestId !== requestId) {
        return;
      }

      if (data.type === "AIExporter_API_ERROR") {
        finishError(
          new Error(
            data.error ?? "Unknown error from AI Exporter page bridge.",
          ),
        );

        return;
      }

      if (data.type !== "AIExporter_API_RESPONSE") {
        return;
      }

      if (!data.data) {
        finishError(
          new Error("AI Exporter page bridge returned an empty API response."),
        );

        return;
      }

      if (finished) {
        return;
      }

      finished = true;

      cleanup();

      resolve(data.data);
    };

    window.addEventListener("message", handleMessage);

    window.postMessage(
      {
        source: "AIExporter",
        ...payload,
        requestId,
      },
      "*",
    );

    /*
     * Safety timeout.
     *
     * If the bridge does not respond, don't leave
     * the Promise hanging forever. The bridge gives ChatGPT
     * up to a minute for a page and another for a smaller
     * one (see page-bridge.ts), and answers with an error of
     * its own when that runs out, so this fires only when
     * the bridge itself is gone.
     */
    timeoutId = window.setTimeout(() => {
      if (finished) {
        return;
      }

      finishError(
        new Error(
          "AI Exporter page bridge timed out while requesting the conversation API.",
        ),
      );
    }, 150_000);
  });
}

function fetchImageFile(
  reference: ApiImageReference | null,
  imageUrl: string | null,
  conversationId: string,
  anyFile = false,
): Promise<{
  base64: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();

    let finished = false;
    let timeoutId: number | undefined;

    const cleanup = (): void => {
      window.removeEventListener("message", handleMessage);

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };

    const finishError = (error: Error): void => {
      if (finished) {
        return;
      }

      finished = true;
      cleanup();
      reject(error);
    };

    const handleMessage = (event: MessageEvent<BridgeResponse>): void => {
      if (
        event.source !== window ||
        event.data?.source !== "AIExporter" ||
        event.data.requestId !== requestId
      ) {
        return;
      }

      if (event.data.type === "AIExporter_API_ERROR") {
        finishError(new Error(event.data.error ?? "Could not download image."));

        return;
      }

      if (event.data.type !== "AIExporter_FILE_DOWNLOAD_RESPONSE") {
        return;
      }

      const downloaded = event.data.imageFile;

      if (
        typeof downloaded?.base64 !== "string" ||
        typeof downloaded.fileName !== "string" ||
        typeof downloaded.mimeType !== "string" ||
        typeof downloaded.sizeBytes !== "number" ||
        downloaded.sizeBytes <= 0 ||
        downloaded.sizeBytes > 8 * 1024 * 1024 ||
        downloaded.base64.length !== Math.ceil(downloaded.sizeBytes / 3) * 4 ||
        // A repeated group would overflow the regex engine's stack on
        // a picture of a few megabytes (see background.ts).
        !/^[A-Za-z0-9+/]*={0,2}$/.test(downloaded.base64)
      ) {
        finishError(new Error("ChatGPT returned an invalid image file."));

        return;
      }

      finished = true;
      cleanup();
      resolve({
        base64: downloaded.base64,
        fileName: downloaded.fileName,
        mimeType: downloaded.mimeType,
        sizeBytes: downloaded.sizeBytes,
      });
    };

    window.addEventListener("message", handleMessage);

    window.postMessage(
      {
        source: "AIExporter",
        type: "AIExporter_FILE_DOWNLOAD_REQUEST",
        requestId,
        conversationId,
        ...(reference
          ? { fileId: reference.fileId, scheme: reference.scheme }
          : {}),
        ...(imageUrl ? { imageUrl } : {}),
        ...(anyFile ? { anyFile: true } : {}),
      },
      "*",
    );

    timeoutId = window.setTimeout(() => {
      finishError(new Error("Timed out while downloading an uploaded image."));
    }, 60000);
  });
}

/*
 * ---------------------------------------------------------
 * LOAD ENTIRE CONVERSATION VIA API
 * ---------------------------------------------------------
 *
 * Initial request:
 *
 * /backend-api/conversations/{id}
 *     ?include_has_versions=true
 *     &num_turns=100
 *
 * Older messages:
 *
 * /backend-api/conversations/{id}/messages
 *     ?before={start_cursor}
 *     &include_has_versions=true
 *     &num_turns=100
 *
 * (100 turns a page rather than the web app's 10 - see
 * PAGE_TURNS in page-bridge.ts.)
 *
 * Pagination continues until:
 *
 * has_previous_page === false
 *
 * This avoids DOM virtualization and scrolling entirely.
 */

/*
 * Prevent an export from starting before the bridge
 * has had a chance to initialize.
 */
let bridgeReady = false;

window.addEventListener("message", (event) => {
  if (event.source !== window) {
    return;
  }

  if (!event.data || event.data.source !== "AIExporter") {
    return;
  }

  if (event.data.type === "BRIDGE_READY") {
    bridgeReady = true;

    devLog("AI Exporter: page bridge ready");
  }
});

async function waitForBridge(): Promise<void> {
  if (bridgeReady) {
    return;
  }

  /*
   * Give the injected MAIN-world script a short time
   * to initialize.
   */
  const timeoutMs = 5000;
  const intervalMs = 50;

  const started = Date.now();

  while (!bridgeReady && Date.now() - started < timeoutMs) {
    await new Promise<void>((resolve) =>
      window.setTimeout(resolve, intervalMs),
    );
  }

  /*
   * We do not necessarily fail here.
   *
   * The bridge may already exist but its READY message
   * may have been emitted before this listener was added.
   *
   * The actual request below will provide the definitive
   * error if the bridge is unavailable.
   */
}

/*
 * `requestedId` names the conversation to load - the bulk export
 * page asks for each of the person's chats in turn - and when
 * it's left out, the one open in the tab is loaded.
 */
async function loadEntireConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  if (IS_CLAUDE_SITE) {
    return loadClaudeConversation(downloadImagesLocally, requestedId);
  }

  if (IS_GEMINI_SITE) {
    return loadGeminiConversation(downloadImagesLocally, requestedId);
  }

  if (IS_DEEPSEEK_SITE) {
    return loadDeepSeekConversation(downloadImagesLocally, requestedId);
  }

  if (IS_GROK_SITE) {
    return loadGrokConversation(downloadImagesLocally, requestedId);
  }

  if (IS_PERPLEXITY_SITE) {
    return loadPerplexityConversation(downloadImagesLocally, requestedId);
  }

  if (NEW_SITE) {
    return loadNewSiteConversation(NEW_SITE, downloadImagesLocally, requestedId);
  }

  await waitForBridge();

  const conversationId = requestedId ?? getConversationIdFromUrl();

  if (!conversationId) {
    throw new Error(
      "Could not determine the ChatGPT conversation ID from the current URL.",
    );
  }

  devLog("AI Exporter: API conversation ID", conversationId);

  /*
   * -----------------------------------------------------
   * COLLECTED MESSAGES
   * -----------------------------------------------------
   */

  const rawById = new Map<string, ApiMessage>();
  const collected = new Map<string, ApiMessage>();

  /*
   * -----------------------------------------------------
   * COLLECT PAGE
   * -----------------------------------------------------
   */

  const collectPage = (currentPage: ConversationPage): void => {
    const messages = currentPage.messages ?? [];

    devLog("AI Exporter: API page contains", messages.length, "raw messages");

    for (const pageMessage of messages) {
      const message = deepResearchReport(pageMessage) ?? pageMessage;
      const id = message.id;

      if (!id) {
        continue;
      }

      const mergedMessage = mergeApiMessages(rawById.get(id), message);

      rawById.set(id, mergedMessage);

      if (isExportableApiMessage(mergedMessage, downloadImagesLocally)) {
        collected.set(id, mergedMessage);
      }
    }
  };

  /*
   * -----------------------------------------------------
   * INITIAL PAGE
   * -----------------------------------------------------
   */

  let page = await fetchConversationPage(conversationId, null);

  let pageNumber = 0;
  const currentNode = page.current_node ?? null;
  // GET /backend-api/conversation/{id}, not the pages
  const wholeTree = isRecord(page.mapping);

  collectPage(page);

  devLog(
    `AI Exporter: API page ${pageNumber}, ` + `collected=${collected.size}`,
  );

  /*
   * -----------------------------------------------------
   * PAGINATION
   * -----------------------------------------------------
   */

  const seenCursors = new Set<string>();

  while (page.page_info?.has_previous_page === true) {
    const cursor = page.page_info.start_cursor;

    if (!cursor) {
      throw new Error(
        "ChatGPT reported that previous pages exist, but no pagination cursor was returned.",
      );
    }

    /*
     * Prevent infinite loops if the API returns
     * the same cursor twice.
     */
    if (seenCursors.has(cursor)) {
      throw new Error(
        "ChatGPT returned a repeated pagination cursor. Pagination was stopped to prevent an infinite loop.",
      );
    }

    seenCursors.add(cursor);

    pageNumber++;

    page = await fetchConversationPage(conversationId, cursor);

    collectPage(page);

    devLog(
      `AI Exporter: API page ${pageNumber}, ` + `collected=${collected.size}`,
    );

    /*
     * Optional progress notification.
     */
    try {
      chrome.runtime.sendMessage({
        type: "EXPORT_PROGRESS",
        collected: collected.size,
      });
    } catch {
      /*
       * Progress reporting must never
       * break the export.
       */
    }
  }

  const messages = resolveActiveMessages(
    rawById,
    collected,
    currentNode,
    downloadImagesLocally,
    wholeTree,
  );

  if (!currentNode) {
    devWarn(
      "AI Exporter: API response did not include current_node; using chronological fallback",
    );
  }

  devLog("AI Exporter: resolved active conversation", {
    currentNode,
    rawMessages: rawById.size,
    messages: messages.length,
  });

  /*
   * -----------------------------------------------------
   * CONVERT TO EXPORT FORMAT
   * -----------------------------------------------------
   */

  const imageFileCache = new Map<string, Promise<ExportImageFile>>();
  const limitImageRequests = createRequestLimiter(2);
  let nextImageIndex = 1;
  let downloadedImageBytes = 0;

  const reserveImageIndex = (): number => nextImageIndex++;
  const addDownloadedImageBytes = (sizeBytes: number): void => {
    if (downloadedImageBytes + sizeBytes > MAX_TOTAL_IMAGE_BYTES) {
      throw new Error(
        "The conversation's images exceed the 20 MB export limit.",
      );
    }

    downloadedImageBytes += sizeBytes;
  };

  /*
   * An uploaded file, saved as "attachments/report.pdf" (see
   * Message.attachmentPaths); null when it couldn't be downloaded,
   * and the message keeps the file's name instead. The name is
   * taken when the download starts, in conversation order.
   */
  const attachmentNames = new Set<string>();
  const uploadedFileCache = new Map<string, Promise<ExportImageFile | null>>();

  const saveUploadedFile = (file: {
    id: string;
    name: string;
  }): Promise<ExportImageFile | null> => {
    const cached = uploadedFileCache.get(file.id);

    if (cached) {
      return cached;
    }

    const path = `attachments/${uniqueAttachmentName(file.name, attachmentNames)}`;
    const pending = /^file[_-][A-Za-z0-9_-]{1,255}$/.test(file.id)
      ? limitImageRequests(async (): Promise<ExportImageFile> => {
          const downloaded = await fetchImageFile(
            { fileId: file.id, scheme: "file-service" },
            null,
            conversationId,
            true,
          );

          addDownloadedImageBytes(downloaded.sizeBytes);

          return {
            path,
            mimeType: downloaded.mimeType,
            base64: downloaded.base64,
            sizeBytes: downloaded.sizeBytes,
          };
        }).catch((error: unknown) => {
          devWarn("AI Exporter: failed to download an uploaded file", error);

          return null;
        })
      : Promise.resolve(null);

    if (file.id) {
      uploadedFileCache.set(file.id, pending);
    }

    return pending;
  };

  const convertedMessages = await Promise.all(
    messages.map(async (message, order): Promise<Message | null> => {
      const id = message.id;

      const role = message.author?.role;

      const extracted = await extractApiMessageContent(
        message,
        conversationId,
        downloadImagesLocally,
        imageFileCache,
        limitImageRequests,
        reserveImageIndex,
        addDownloadedImageBytes,
        saveUploadedFile,
      );

      if (
        !id ||
        (role !== "user" && role !== "assistant" && role !== "tool") ||
        !extracted.content
      ) {
        return null;
      }

      const seconds = getApiMessageSeconds(message);
      const time = seconds === undefined ? undefined : timeFromSeconds(seconds);

      if (role === "user") {
        return {
          id,
          role,
          // An app the message calls - "[$deep-research](app://connector_openai_deep_research)" - by its name
          content: extracted.content.replace(
            /\[\$([\w-]+)\]\(app:\/\/[^)\s]*\)/g,
            "$1",
          ),
          order,
          imagePaths: extracted.imagePaths,
          ...(extracted.attachmentPaths.length > 0
            ? { attachmentPaths: extracted.attachmentPaths }
            : {}),
          ...messageMetadata(time),
        };
      }

      // A picture ChatGPT made is part of the reply, by the model that
      // called the image tool.
      if (role === "tool") {
        const model = [message, ...chatGptTurn(message, rawById, getApiMessageParentId).reverse()]
          .map((step) => chatGptModel(step.metadata))
          .find(Boolean);

        return {
          id,
          role: "assistant",
          content: extracted.content,
          order,
          imagePaths: extracted.imagePaths,
          ...messageMetadata(time, model),
        };
      }

      // Citations become notes - the search results a <Cite> names
      // can be in the metadata of the turn's tool calls - and the
      // thinking comes from the reasoning messages before the reply.
      const sources = new ReplySources();
      const content = convertChatGptCitations(
        extracted.content,
        message.metadata,
        sources,
        chatGptTurn(message, rawById, getApiMessageParentId).map(
          (step) => step.metadata,
        ),
      );
      const thinking = chatGptThinking(message, rawById, getApiMessageParentId);

      return {
        id,
        role,
        content,
        order,
        imagePaths: extracted.imagePaths,
        ...replyExtras(thinking, sources),
        ...messageMetadata(time, chatGptModel(message.metadata)),
      };
    }),
  );

  // A reply and the picture made for it are one message.
  const result: Message[] = [];

  for (const message of convertedMessages) {
    const last = result[result.length - 1];

    if (!message) {
      continue;
    }

    if (
      last?.role === "assistant" &&
      message.role === "assistant" &&
      !message.sources &&
      !message.thinking
    ) {
      last.content = `${last.content}\n\n${message.content}`;
      last.imagePaths = [...(last.imagePaths ?? []), ...(message.imagePaths ?? [])];
      last.model ??= message.model;
      continue;
    }

    result.push({ ...message, order: result.length });
  }
  const settledImages = await Promise.allSettled(imageFileCache.values());
  const images = [
    ...settledImages.flatMap((item) =>
      item.status === "fulfilled" ? [item.value] : [],
    ),
    ...(await Promise.all(uploadedFileCache.values())).filter(
      (file): file is ExportImageFile => file !== null,
    ),
  ];

  /*
   * -----------------------------------------------------
   * FINAL LOG
   * -----------------------------------------------------
   */

  devLog("AI Exporter: API export complete", {
    conversationId,
    pages: pageNumber + 1,
    messages: result.length,
    images: images.length,
  });

  result.forEach((message, index) => {
    devLog(`${index + 1} ${message.role}:`, message.content.substring(0, 70));
  });

  return { messages: result, images };
}

/*
 * ---------------------------------------------------------
 * LOAD CLAUDE CONVERSATION
 * ---------------------------------------------------------
 *
 * claude.ai needs no page bridge: its API authenticates with
 * the session cookie, and requests from this script to the
 * page's own origin are same-origin requests that carry it,
 * in Chrome and Firefox alike. A single request returns the
 * whole conversation, every branch included - no pagination:
 *
 * /api/organizations/{org}/chat_conversations/{id}
 *     ?tree=True
 *     &rendering_mode=messages
 *     &render_all_tools=true
 *
 * claude-conversation.ts picks the branch on screen and turns
 * it into export messages; this part makes the requests and
 * downloads the images.
 */

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function fetchClaudeApi(path: string): Promise<Response> {
  return fetch(new URL(path, window.location.origin), {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
}

async function fetchClaudeConversation(
  conversationId: string,
): Promise<ClaudeConversation> {
  const triedOrganizations = new Set<string>();

  /*
   * null when the conversation belongs to another of the
   * person's organizations - claude.ai answers 403 or 404.
   */
  const fetchFromOrganization = async (
    organizationId: string,
  ): Promise<ClaudeConversation | null> => {
    triedOrganizations.add(organizationId);

    const response = await fetchClaudeApi(
      buildClaudeConversationPath(organizationId, conversationId),
    );

    if (response.status === 403 || response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Claude API request failed: ${response.status}`);
    }

    const data: unknown = await response.json();

    if (!isRecord(data) || !Array.isArray(data.chat_messages)) {
      throw new Error("Claude returned an unexpected conversation format.");
    }

    return data as ClaudeConversation;
  };

  const lastActiveOrganizationId = getClaudeOrganizationIdFromCookie(
    document.cookie,
  );

  if (lastActiveOrganizationId) {
    const conversation = await fetchFromOrganization(lastActiveOrganizationId);

    if (conversation) {
      return conversation;
    }
  }

  const organizationsResponse = await fetchClaudeApi("/api/organizations");

  if (!organizationsResponse.ok) {
    throw new Error(
      `Claude API request failed: ${organizationsResponse.status}`,
    );
  }

  const organizationIds = getClaudeChatOrganizationIds(
    await organizationsResponse.json(),
  );

  for (const organizationId of organizationIds) {
    if (triedOrganizations.has(organizationId)) {
      continue;
    }

    const conversation = await fetchFromOrganization(organizationId);

    if (conversation) {
      return conversation;
    }
  }

  throw new Error("Claude could not find this conversation.");
}

async function downloadClaudeFile(
  path: string,
): Promise<{ base64: string; mimeType: string; sizeBytes: number }> {
  const url = new URL(path, window.location.origin);

  /*
   * The request carries the person's claude.ai session, so
   * images are only ever requested from claude.ai's own API.
   */
  if (
    url.origin !== window.location.origin ||
    !url.pathname.startsWith("/api/")
  ) {
    throw new Error("Claude returned an image URL outside its API.");
  }

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(
      `Claude image download failed: ${response.status} ${response.statusText}`,
    );
  }

  if (Number(response.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) {
    throw new Error("The image is larger than the 8 MB export limit.");
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("The image is empty or larger than the 8 MB export limit.");
  }

  return {
    base64: bytesToBase64(bytes),
    mimeType: response.headers.get("content-type") ?? "",
    sizeBytes: bytes.byteLength,
  };
}

async function loadClaudeConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const conversationId =
    requestedId ?? getClaudeConversationId(window.location.pathname);

  if (!conversationId) {
    throw new Error(
      "Could not determine the Claude conversation ID from the current URL.",
    );
  }

  devLog("AI Exporter: Claude conversation ID", conversationId);

  const conversation = await fetchClaudeConversation(conversationId);
  const exportMessages = convertClaudeMessages(
    resolveClaudeActiveBranch(conversation),
  );

  const imageFileCache = new Map<string, Promise<ExportImageFile>>();
  const limitImageRequests = createRequestLimiter(2);
  let nextImageIndex = 1;
  let downloadedImageBytes = 0;

  const getImageFile = (
    image: ClaudeImage & { url: string },
  ): Promise<ExportImageFile> => {
    let pendingImage = imageFileCache.get(image.url);

    if (!pendingImage) {
      const imageIndex = nextImageIndex++;

      pendingImage = limitImageRequests(async () => {
        const downloaded = await downloadClaudeFile(image.url);
        const fileType = getImageFileType(image.fileName, downloaded.mimeType);

        if (!fileType) {
          throw new Error(
            "The downloaded attachment is not a supported image type.",
          );
        }

        if (downloadedImageBytes + downloaded.sizeBytes > MAX_TOTAL_IMAGE_BYTES) {
          throw new Error(
            "The conversation's images exceed the 20 MB export limit.",
          );
        }

        downloadedImageBytes += downloaded.sizeBytes;

        return {
          path: `images/image-${String(imageIndex).padStart(3, "0")}.${fileType.extension}`,
          mimeType: fileType.mimeType,
          base64: downloaded.base64,
          sizeBytes: downloaded.sizeBytes,
        };
      });
      imageFileCache.set(image.url, pendingImage);
    }

    return pendingImage;
  };

  /*
   * An uploaded file, saved as "attachments/notes.txt" (see
   * Message.attachmentPaths): a text file from its text, a PDF
   * downloaded. null when it's too large or the download failed,
   * and the message keeps the file's name instead. The name is
   * taken before any download, so names don't depend on which
   * download finishes first.
   */
  const attachmentNames = new Set<string>();
  const attachmentFiles: Promise<ExportImageFile | null>[] = [];

  const readAttachment = async (
    path: string,
    file: { name: string; text: string } | { name: string; url: string },
  ): Promise<ExportImageFile | null> => {
    if ("text" in file) {
      const bytes = new TextEncoder().encode(file.text);

      return bytes.length > MAX_ATTACHMENT_BYTES
        ? null
        : {
            path,
            mimeType: "text/plain",
            base64: bytesToBase64(bytes),
            sizeBytes: bytes.length,
          };
    }

    try {
      const downloaded = await limitImageRequests(() =>
        downloadClaudeFile(file.url),
      );

      if (downloadedImageBytes + downloaded.sizeBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error("The conversation's files exceed the 20 MB export limit.");
      }

      downloadedImageBytes += downloaded.sizeBytes;

      return {
        path,
        mimeType:
          downloaded.mimeType.split(";", 1)[0].trim() ||
          "application/octet-stream",
        base64: downloaded.base64,
        sizeBytes: downloaded.sizeBytes,
      };
    } catch (error) {
      devWarn("AI Exporter: failed to download a Claude file", error);

      return null;
    }
  };

  const getAttachment = (
    file: { name: string; text: string } | { name: string; url: string },
  ): Promise<ExportImageFile | null> => {
    const pending = readAttachment(
      `attachments/${uniqueAttachmentName(file.name, attachmentNames)}`,
      file,
    );

    attachmentFiles.push(pending);

    return pending;
  };

  const convertedMessages = await Promise.all(
    exportMessages.map(
      async (message): Promise<Omit<Message, "order"> | null> => {
        let imageNumber = 0;

        const renderedParts = await Promise.all(
          message.parts.map(
            async (
              part,
            ): Promise<{
              text: string;
              imagePath?: string;
              attachmentPath?: string;
            }> => {
              if (part.kind === "text") {
                return { text: part.text };
              }

              if (part.kind === "file") {
                const file = downloadImagesLocally
                  ? await getAttachment(part.file)
                  : null;

                return file
                  ? {
                      text: `[Attachment: ${file.path.slice("attachments/".length)}](${file.path})`,
                      attachmentPath: file.path,
                    }
                  : { text: `[Attachment: ${part.file.name}]` };
              }

              // Like ChatGPT uploads: left out unless image bundling is on.
              if (!downloadImagesLocally) {
                return { text: "" };
              }

              const number = ++imageNumber;
              const { url, fileName } = part.image;

              if (!url) {
                return { text: "[Image attachment could not be downloaded]" };
              }

              try {
                const imageFile = await getImageFile({ url, fileName });

                return {
                  text: `![Image ${number}](${imageFile.path})`,
                  imagePath: imageFile.path,
                };
              } catch (error) {
                devWarn("AI Exporter: failed to download a Claude image", error);

                return { text: "[Image attachment could not be downloaded]" };
              }
            },
          ),
        );

        const content = renderedParts
          .map((part) => part.text)
          .filter(Boolean)
          .join("\n\n")
          .trim();

        return content
          ? {
              id: message.id,
              role: message.role,
              content,
              imagePaths: [
                ...new Set(
                  renderedParts.flatMap((part) =>
                    part.imagePath ? [part.imagePath] : [],
                  ),
                ),
              ],
              ...(renderedParts.some((part) => part.attachmentPath)
                ? {
                    attachmentPaths: renderedParts.flatMap((part) =>
                      part.attachmentPath ? [part.attachmentPath] : [],
                    ),
                  }
                : {}),
              ...messageExtras(message),
            }
          : null;
      },
    ),
  );

  const result = convertedMessages
    .filter((message): message is Omit<Message, "order"> => message !== null)
    .map((message, order) => ({ ...message, order }));
  const settledImages = await Promise.allSettled(imageFileCache.values());
  const images = [
    ...settledImages.flatMap((item) =>
      item.status === "fulfilled" ? [item.value] : [],
    ),
    ...(await Promise.all(attachmentFiles)).filter(
      (file): file is ExportImageFile => file !== null,
    ),
  ];

  devLog("AI Exporter: Claude export complete", {
    conversationId,
    rawMessages: conversation.chat_messages?.length ?? 0,
    messages: result.length,
    images: images.length,
  });

  return { messages: result, images };
}

/*
 * ---------------------------------------------------------
 * LOAD GEMINI CONVERSATION
 * ---------------------------------------------------------
 *
 * Like claude.ai, gemini.google.com needs no page bridge. Its
 * web app reads conversations through Google's batchexecute
 * endpoint, which authenticates with the session cookie - sent
 * with this script's same-origin requests too - plus an XSRF
 * token from the page's own HTML. Each request returns ten
 * turns, newest first, and a cursor for the ten before them:
 *
 * POST /_/BardChatUi/data/batchexecute
 *     ?rpcids=hNvQHb&source-path=...&bl=...&f.sid=...&rt=c
 *     f.req=[[["hNvQHb","[\"c_{id}\",10,{cursor},...]",...]]]
 *     &at={XSRF token}
 *
 * gemini-conversation.ts builds the requests and turns the
 * answers into export messages; this part makes the requests
 * and downloads the images.
 */

/* Ten turns a page: a 10,000-turn conversation. */
const MAX_GEMINI_PAGES = 1000;

/*
 * The tokens sit in an inline script the page loaded with
 * (window.WIZ_global_data). They're read from the DOM: this
 * script can't see the page's JavaScript variables.
 */
function readGeminiTokensFromPage(): GeminiPageTokens | null {
  for (const script of Array.from(document.scripts)) {
    const text = script.src ? "" : (script.textContent ?? "");

    if (text.includes("SNlM0e")) {
      const tokens = readGeminiPageTokens(text);

      if (tokens) {
        return tokens;
      }
    }
  }

  return null;
}

/*
 * Fresh tokens from the app's start page, for when the page's
 * own can't be found or have expired (the tab has been open a
 * long time).
 */
async function fetchGeminiTokens(
  accountPrefix: string,
): Promise<GeminiPageTokens> {
  const response = await fetch(
    new URL(`${accountPrefix}/app`, window.location.origin),
    {
      method: "GET",
      credentials: "include",
      headers: { Accept: "text/html" },
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini request failed: ${response.status}`);
  }

  const tokens = readGeminiPageTokens(await response.text());

  if (!tokens) {
    throw new Error("Sign in to Gemini to export this conversation.");
  }

  return tokens;
}

/*
 * The request can carry the person's Google session, so images
 * are only ever requested from Google's image hosts. Gemini's
 * uploads need that session but don't let the chat page read
 * them, so the background page (when the person allowed it) and
 * the picture on screen are tried too - see attachment-fetcher.ts.
 */
function downloadGeminiImage(
  image: GeminiImage & { url: string },
): Promise<FetchedAttachment> {
  const urls = [image.url, ...(image.alternates ?? [])].filter(isGeminiImageUrl);

  if (urls.length === 0) {
    return Promise.reject(
      new Error("Gemini returned an image URL outside Google's image hosts."),
    );
  }

  return fetchAttachment(urls, {
    withSession: true,
    background: true,
    fromPage: true,
  });
}

async function loadGeminiConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  /*
   * Another conversation than the open one is requested the way
   * its own page would, under this tab's Google account.
   */
  const pathname = requestedId
    ? `${getGeminiAccountPrefix(window.location.pathname)}/app/${requestedId}`
    : window.location.pathname;
  const conversationId = getGeminiConversationId(pathname);

  if (!conversationId) {
    throw new Error(
      "Could not determine the Gemini conversation ID from the current URL.",
    );
  }

  devLog("AI Exporter: Gemini conversation ID", conversationId);

  const accountPrefix = getGeminiAccountPrefix(pathname);
  let tokens = readGeminiTokensFromPage();
  let tokensAreFresh = tokens === null;

  tokens ??= await fetchGeminiTokens(accountPrefix);

  /*
   * batchexecute's _reqid: the web app starts it at a random
   * number and adds 100000 for every request.
   */
  let requestId = 10000 + Math.floor(Math.random() * 90000);

  const fetchPage = (
    pageTokens: GeminiPageTokens,
    cursor: string | null,
  ): Promise<Response> => {
    const request = buildGeminiReadRequest({
      conversationId,
      cursor,
      tokens: pageTokens,
      accountPrefix,
      sourcePath: pathname,
      requestId,
    });

    requestId += 100000;

    return fetch(new URL(request.path, window.location.origin), {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "X-Same-Domain": "1",
      },
      body: request.body,
    });
  };

  const turns: unknown[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | null = null;

  for (let pageNumber = 1; ; pageNumber++) {
    let response = await fetchPage(tokens, cursor);

    /*
     * The page's token has most likely expired - tried once more
     * with fresh ones.
     */
    if (
      (response.status === 400 || response.status === 401) &&
      !tokensAreFresh
    ) {
      tokens = await fetchGeminiTokens(accountPrefix);
      tokensAreFresh = true;
      response = await fetchPage(tokens, cursor);
    }

    if (!response.ok) {
      throw new Error(`Gemini API request failed: ${response.status}`);
    }

    const page = parseGeminiTurnsPage(await response.text());

    turns.push(...page.turns);

    devLog(`AI Exporter: Gemini page ${pageNumber}, turns=${turns.length}`);

    if (!page.nextCursor || page.turns.length === 0) {
      break;
    }

    if (seenCursors.has(page.nextCursor)) {
      throw new Error(
        "Gemini returned a repeated pagination cursor. Pagination was stopped to prevent an infinite loop.",
      );
    }

    if (pageNumber >= MAX_GEMINI_PAGES) {
      throw new Error("The Gemini conversation is too long to export.");
    }

    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;

    /*
     * Optional progress notification - a prompt and a reply per
     * turn. Never allowed to break the export, not even when the
     * popup has closed and nothing receives it.
     */
    try {
      void Promise.resolve(
        chrome.runtime.sendMessage({
          type: "EXPORT_PROGRESS",
          collected: turns.length * 2,
        }),
      ).catch(() => undefined);
    } catch {
      /* Progress reporting must never break the export. */
    }
  }

  const exportMessages = convertGeminiTurns(turns);

  const imageFileCache = new Map<string, Promise<ExportImageFile>>();
  const limitImageRequests = createRequestLimiter(2);
  let nextImageIndex = 1;
  let downloadedImageBytes = 0;

  const getImageFile = (
    image: GeminiImage & { url: string },
  ): Promise<ExportImageFile> => {
    let pendingImage = imageFileCache.get(image.url);

    if (!pendingImage) {
      const imageIndex = nextImageIndex++;

      pendingImage = limitImageRequests(async () => {
        const downloaded = await downloadGeminiImage(image);
        const fileType = getImageFileType(image.fileName, downloaded.mimeType);

        if (!fileType) {
          throw new Error(
            "The downloaded attachment is not a supported image type.",
          );
        }

        if (downloadedImageBytes + downloaded.sizeBytes > MAX_TOTAL_IMAGE_BYTES) {
          throw new Error(
            "The conversation's images exceed the 20 MB export limit.",
          );
        }

        downloadedImageBytes += downloaded.sizeBytes;

        return {
          path: `images/image-${String(imageIndex).padStart(3, "0")}.${fileType.extension}`,
          mimeType: fileType.mimeType,
          base64: downloaded.base64,
          sizeBytes: downloaded.sizeBytes,
        };
      });
      imageFileCache.set(image.url, pendingImage);
    }

    return pendingImage;
  };

  const convertedMessages = await Promise.all(
    exportMessages.map(
      async (message): Promise<Omit<Message, "order"> | null> => {
        let imageNumber = 0;

        const renderedParts = await Promise.all(
          message.parts.map(
            async (part): Promise<{ text: string; imagePath?: string }> => {
              if (part.kind === "text") {
                return { text: part.text };
              }

              // Like ChatGPT and Claude images: left out unless image bundling is on.
              if (!downloadImagesLocally) {
                return { text: "" };
              }

              const number = ++imageNumber;
              const { url } = part.image;

              if (!url) {
                return { text: "[Image attachment could not be downloaded]" };
              }

              try {
                const imageFile = await getImageFile({ ...part.image, url });

                return {
                  text: `![Image ${number}](${imageFile.path})`,
                  imagePath: imageFile.path,
                };
              } catch (error) {
                devWarn("AI Exporter: failed to download a Gemini image", error);

                return { text: "[Image attachment could not be downloaded]" };
              }
            },
          ),
        );

        const content = renderedParts
          .map((part) => part.text)
          .filter(Boolean)
          .join("\n\n")
          .trim();

        return content
          ? {
              id: message.id,
              role: message.role,
              content,
              imagePaths: [
                ...new Set(
                  renderedParts.flatMap((part) =>
                    part.imagePath ? [part.imagePath] : [],
                  ),
                ),
              ],
              ...messageExtras(message),
            }
          : null;
      },
    ),
  );

  const result = convertedMessages
    .filter((message): message is Omit<Message, "order"> => message !== null)
    .map((message, order) => ({ ...message, order }));
  const settledImages = await Promise.allSettled(imageFileCache.values());
  const images = settledImages.flatMap((item) =>
    item.status === "fulfilled" ? [item.value] : [],
  );

  devLog("AI Exporter: Gemini export complete", {
    conversationId,
    turns: turns.length,
    messages: result.length,
    images: images.length,
  });

  return { messages: result, images };
}

/*
 * ---------------------------------------------------------
 * LOAD DEEPSEEK, GROK AND PERPLEXITY CONVERSATIONS
 * ---------------------------------------------------------
 *
 * Their APIs take the session the page already has: DeepSeek the token
 * its web app keeps in localStorage, Grok and Perplexity their
 * session cookies, which this script's same-origin requests send
 * too. deepseek-conversation.ts, grok-conversation.ts and
 * perplexity-conversation.ts read the answers; what's here makes
 * the requests and turns their messages - text and image parts,
 * like Claude's and Gemini's - into the export's.
 */

type SiteMessagePart =
  | { kind: "text"; text: string }
  | { kind: "image"; image: { url: string | null; fileName: string } };

interface SiteExportMessage {
  id: string;
  role: "user" | "assistant";
  parts: SiteMessagePart[];
  thinking?: string;
  sources?: ReplySource[];
  time?: number;
  model?: string;
}

/* A long Perplexity thread, fifty questions a page */
const MAX_THREAD_PAGES = 200;

/*
 * A same-origin API request, answered with its JSON. A refused
 * session gets the plain "sign in" message rather than a status
 * code.
 */
async function fetchSiteJson(
  siteName: string,
  path: string,
  init: { method?: string; body?: string; headers?: Record<string, string> } = {},
): Promise<unknown> {
  const response = await fetch(new URL(path, window.location.origin), {
    method: init.method ?? "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    ...(init.body ? { body: init.body } : {}),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(`Sign in to ${siteName} to export this conversation.`);
  }

  if (!response.ok) {
    throw new Error(`${siteName} API request failed: ${response.status}`);
  }

  return response.json();
}

/*
 * An image from one of these sites. A same-origin request carries
 * the person's session; one to another host (a file or image
 * service) goes without it, so their cookies never go elsewhere.
 */
async function downloadSiteImage(
  url: string,
): Promise<{ base64: string; mimeType: string; sizeBytes: number }> {
  const address = new URL(url);

  if (address.protocol !== "https:" || address.username || address.password) {
    throw new Error("The image's address isn't a safe web address.");
  }

  const response = await fetch(address, {
    method: "GET",
    credentials: address.origin === window.location.origin ? "include" : "omit",
  });

  if (!response.ok) {
    throw new Error(
      `Image download failed: ${response.status} ${response.statusText}`,
    );
  }

  if (Number(response.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES) {
    throw new Error("The image is larger than the 8 MB export limit.");
  }

  const bytes = new Uint8Array(await response.arrayBuffer());

  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("The image is empty or larger than the 8 MB export limit.");
  }

  return {
    base64: bytesToBase64(bytes),
    mimeType: response.headers.get("content-type") ?? "",
    sizeBytes: bytes.byteLength,
  };
}

/*
 * The site's messages as the export's: text parts joined, and
 * images downloaded and pointed to - or, like everywhere else,
 * left out unless image bundling is on.
 */
async function toExportMessages(
  siteMessages: SiteExportMessage[],
  downloadImagesLocally: boolean,
): Promise<ConversationLoadResult> {
  const imageFileCache = new Map<string, Promise<ExportImageFile>>();
  const limitImageRequests = createRequestLimiter(2);
  let nextImageIndex = 1;
  let downloadedImageBytes = 0;

  const getImageFile = (url: string, fileName: string): Promise<ExportImageFile> => {
    let pendingImage = imageFileCache.get(url);

    if (!pendingImage) {
      const imageIndex = nextImageIndex++;

      pendingImage = limitImageRequests(async () => {
        const downloaded = await downloadSiteImage(url);
        const fileType = getImageFileType(fileName, downloaded.mimeType);

        if (!fileType) {
          throw new Error("The downloaded attachment is not a supported image type.");
        }

        if (downloadedImageBytes + downloaded.sizeBytes > MAX_TOTAL_IMAGE_BYTES) {
          throw new Error("The conversation's images exceed the 20 MB export limit.");
        }

        downloadedImageBytes += downloaded.sizeBytes;

        return {
          path: `images/image-${String(imageIndex).padStart(3, "0")}.${fileType.extension}`,
          mimeType: fileType.mimeType,
          base64: downloaded.base64,
          sizeBytes: downloaded.sizeBytes,
        };
      });
      imageFileCache.set(url, pendingImage);
    }

    return pendingImage;
  };

  const converted = await Promise.all(
    siteMessages.map(async (message): Promise<Omit<Message, "order"> | null> => {
      let imageNumber = 0;

      const renderedParts = await Promise.all(
        message.parts.map(
          async (part): Promise<{ text: string; imagePath?: string }> => {
            if (part.kind === "text") {
              return { text: part.text };
            }

            if (!downloadImagesLocally) {
              return { text: "" };
            }

            const number = ++imageNumber;

            if (!part.image.url) {
              return { text: "[Image attachment could not be downloaded]" };
            }

            try {
              const imageFile = await getImageFile(part.image.url, part.image.fileName);

              return {
                text: `![Image ${number}](${imageFile.path})`,
                imagePath: imageFile.path,
              };
            } catch (error) {
              devWarn("AI Exporter: failed to download an image", error);

              return { text: "[Image attachment could not be downloaded]" };
            }
          },
        ),
      );

      const content = renderedParts
        .map((part) => part.text)
        .filter(Boolean)
        .join("\n\n")
        .trim();

      return content
        ? {
            id: message.id,
            role: message.role,
            content,
            imagePaths: [
              ...new Set(
                renderedParts.flatMap((part) => (part.imagePath ? [part.imagePath] : [])),
              ),
            ],
            ...messageExtras(message),
          }
        : null;
    }),
  );

  const settledImages = await Promise.allSettled(imageFileCache.values());

  return {
    messages: converted
      .filter((message): message is Omit<Message, "order"> => message !== null)
      .map((message, order) => ({ ...message, order })),
    images: settledImages.flatMap((item) =>
      item.status === "fulfilled" ? [item.value] : [],
    ),
  };
}

function reportProgress(collected: number): void {
  try {
    void Promise.resolve(
      chrome.runtime.sendMessage({ type: "EXPORT_PROGRESS", collected }),
    ).catch(() => undefined);
  } catch {
    /* Progress reporting must never break the export. */
  }
}

/*
 * DeepSeek's API wants the token its web app keeps in
 * localStorage, which this script can read: the page's storage
 * is its own too.
 */
function deepSeekRequestHeaders(): Record<string, string> {
  let raw: string | null = null;

  try {
    raw = window.localStorage.getItem("userToken");
  } catch {
    /* Storage blocked: treated as signed out. */
  }

  const token = readDeepSeekToken(raw);

  if (!token) {
    throw new Error("Sign in to DeepSeek to export this conversation.");
  }

  return deepSeekHeaders(
    token,
    document.documentElement.lang || navigator.language || "en-US",
    new Date().getTimezoneOffset(),
  );
}

async function loadDeepSeekConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const conversationId =
    requestedId ?? getDeepSeekConversationId(window.location.pathname);

  if (!conversationId) {
    throw new Error(
      "Could not determine the DeepSeek conversation ID from the current URL.",
    );
  }

  const data = await fetchSiteJson("DeepSeek", buildDeepSeekHistoryPath(conversationId), {
    headers: deepSeekRequestHeaders(),
  });
  const messages = convertDeepSeekConversation(unwrapDeepSeekResponse(data));

  devLog("AI Exporter: DeepSeek export", { conversationId, messages: messages.length });

  return toExportMessages(messages, downloadImagesLocally);
}

/* Grok answers load-responses fifty at a time */
const GROK_RESPONSES_PER_REQUEST = 50;

async function loadGrokConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const conversationId =
    requestedId ?? getGrokConversationId(window.location.pathname);

  if (!conversationId) {
    throw new Error("Could not determine the Grok conversation ID from the current URL.");
  }

  const ids = parseGrokResponseNodes(
    await fetchSiteJson("Grok", buildGrokNodesPath(conversationId)),
  );
  const responses: unknown[] = [];

  for (let start = 0; start < ids.length; start += GROK_RESPONSES_PER_REQUEST) {
    const page = await fetchSiteJson("Grok", buildGrokLoadPath(conversationId), {
      method: "POST",
      body: JSON.stringify({
        responseIds: ids.slice(start, start + GROK_RESPONSES_PER_REQUEST),
      }),
    });

    responses.push(...parseGrokResponses(page));
    reportProgress(responses.length);
  }

  // Another conversation than the open one is exported as it was last shown.
  const activeResponseId = requestedId
    ? null
    : getGrokActiveResponseId(window.location.search);
  const messages = convertGrokResponses(responses, activeResponseId);

  devLog("AI Exporter: Grok export", { conversationId, messages: messages.length });

  return toExportMessages(messages, downloadImagesLocally);
}

/* A thread's questions and answers, fifty a request */
const PERPLEXITY_ENTRIES_PER_REQUEST = 50;

async function loadPerplexityConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const thread =
    requestedId ?? getPerplexityThreadSlug(window.location.pathname);

  if (!thread) {
    throw new Error(
      "Could not determine the Perplexity thread from the current URL.",
    );
  }

  const entries: unknown[] = [];

  for (let page = 0; page < MAX_THREAD_PAGES; page++) {
    const parsed = parsePerplexityThread(
      await fetchSiteJson(
        "Perplexity",
        buildPerplexityThreadPath(thread, entries.length, PERPLEXITY_ENTRIES_PER_REQUEST),
        { headers: PERPLEXITY_HEADERS },
      ),
    );

    entries.push(...parsed.entries);
    reportProgress(entries.length * 2);

    if (!parsed.hasNextPage || parsed.entries.length === 0) {
      break;
    }
  }

  const messages = convertPerplexityEntries(entries);

  devLog("AI Exporter: Perplexity export", { thread, messages: messages.length });

  return toExportMessages(messages, downloadImagesLocally);
}

/*
 * ---------------------------------------------------------
 * LOAD THE SITES ADDED IN 2.4
 * ---------------------------------------------------------
 *
 * Microsoft Copilot, Kimi, Doubao, Qwen Chat, Qianwen, Yuanbao and
 * Z.ai are read from their web apps' APIs like the sites above,
 * with the session the page has (its cookies, or the token its web
 * app keeps in localStorage); the *-conversation.ts modules read
 * the answers. Le Chat and Meta AI have no API to read, so the
 * open conversation is read from the page (dom-conversation.ts).
 */
const NEW_SITE_NAMES: Record<NewSite, string> = {
  copilot: "Copilot",
  mistral: "Le Chat",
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

function storedItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storedEntries(): [string, string | null][] {
  try {
    const storage = window.localStorage;

    return Array.from({ length: storage.length }, (_, index) => {
      const key = storage.key(index) ?? "";

      return [key, storage.getItem(key)] as [string, string | null];
    });
  } catch {
    return [];
  }
}

function cookieValue(name: string): string {
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`),
  );

  try {
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return match?.[1] ?? "";
  }
}

/* The addresses the page has requested, newest last */
function requestedUrls(): string[] {
  try {
    return performance.getEntriesByType("resource").map((entry) => entry.name);
  } catch {
    return [];
  }
}

function pageTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function newRequestId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function missingConversationId(siteName: string): Error {
  return new Error(
    `Could not determine the ${siteName} conversation ID from the current URL.`,
  );
}

async function loadKimiConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getKimiConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Kimi");
  }

  const messages: Record<string, unknown>[] = [];
  let pageToken = "";

  for (let page = 0; page < MAX_THREAD_PAGES; page++) {
    const parsed = parseKimiMessagesPage(
      await fetchSiteJson("Kimi", KIMI_MESSAGES_PATH, {
        method: "POST",
        body: kimiMessagesBody(id, pageToken),
        headers: kimiRequestHeaders(),
      }),
    );

    messages.push(...parsed.messages);
    reportProgress(messages.length);

    if (!parsed.nextPageToken || parsed.nextPageToken === pageToken || parsed.messages.length === 0) {
      break;
    }

    pageToken = parsed.nextPageToken;
  }

  return toExportMessages(convertKimiMessages(messages), downloadImagesLocally);
}

function kimiRequestHeaders(): Record<string, string> {
  const token = readKimiToken(storedItem("access_token"));

  if (!token) {
    throw new Error("Sign in to Kimi to export this conversation.");
  }

  return kimiHeaders(token, navigator.language || "zh-CN", pageTimeZone());
}

function doubaoRequestQuery(): string {
  return doubaoQuery(
    requestedUrls(),
    storedItem("desktop_device_id"),
    storedItem("flow_tea_user_id"),
    navigator.language || "zh-CN",
  );
}

async function loadDoubaoConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getDoubaoConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Doubao");
  }

  const query = doubaoRequestQuery();
  const messages: Record<string, unknown>[] = [];
  let anchor = Number.MAX_SAFE_INTEGER;

  for (let page = 0; page < MAX_THREAD_PAGES; page++) {
    const parsed = parseDoubaoMessagesPage(
      await fetchSiteJson("Doubao", `${DOUBAO_MESSAGES_PATH}${query}`, {
        method: "POST",
        body: doubaoMessagesBody(id, anchor, newRequestId()),
        headers: DOUBAO_HEADERS,
      }),
    );

    messages.push(...parsed.messages);
    reportProgress(messages.length);

    if (!parsed.hasMore || parsed.nextAnchor === null || parsed.nextAnchor >= anchor) {
      break;
    }

    anchor = parsed.nextAnchor;
  }

  return toExportMessages(convertDoubaoMessages(messages), downloadImagesLocally);
}

async function loadQwenConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getQwenConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Qwen");
  }

  const data = await fetchSiteJson("Qwen", buildQwenChatPath(id), { headers: QWEN_HEADERS });

  return toExportMessages(convertQwenChat(data), downloadImagesLocally);
}

function zaiRequestHeaders(): Record<string, string> {
  const token = storedItem("token");

  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function loadZaiConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getQwenConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Z.ai");
  }

  const headers = zaiRequestHeaders();
  const tree = await fetchSiteJson("Z.ai", buildZaiChatPath(id), { headers });
  const ids = zaiMessageIds(tree);
  const contents: Record<string, unknown> = {};

  try {
    for (let start = 0; start < ids.length; start += 100) {
      const batch = record(
        await fetchSiteJson("Z.ai", buildZaiBatchPath(id), {
          method: "POST",
          body: JSON.stringify({ ids: ids.slice(start, start + 100) }),
          headers,
        }),
      );

      Object.assign(contents, record("data" in batch ? batch.data : batch));
      reportProgress(Object.keys(contents).length);
    }
  } catch (error) {
    // Older chats keep their text in the tree itself.
    devWarn("AI Exporter: Z.ai message contents unavailable", error);
  }

  return toExportMessages(convertZaiChat(tree, contents), downloadImagesLocally);
}

function qianwenClient(): QianwenClient {
  return {
    deviceId: storedItem("uc-stat-dn") ?? "",
    version: qianwenVersion(requestedUrls()),
    language: navigator.language || "zh-CN",
    timeZone: pageTimeZone(),
    xsrfToken: cookieValue("XSRF-TOKEN"),
  };
}

async function fetchQianwen(
  client: QianwenClient,
  path: string,
  query: Record<string, string>,
  body?: string,
): Promise<Record<string, unknown>> {
  return unwrapQianwen(
    await fetchSiteJson("Qianwen", qianwenUrl(client, path, query), {
      method: body ? "POST" : "GET",
      headers: qianwenHeaders(client),
      ...(body ? { body } : {}),
    }),
  );
}

async function loadQianwenConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getQianwenConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Qianwen");
  }

  const client = qianwenClient();
  const turns: Record<string, unknown>[] = [];
  let pos = "";

  for (let page = 1; page <= MAX_THREAD_PAGES; page++) {
    const parsed = parseQianwenTurnsPage(
      await fetchQianwen(client, "/api/v1/session/msg/list", qianwenTurnsQuery(id, page, pos)),
    );

    turns.push(...parsed.turns);
    reportProgress(turns.length * 2);

    if (!parsed.nextPos || parsed.nextPos === pos || parsed.turns.length === 0) {
      break;
    }

    pos = parsed.nextPos;
  }

  // A turn listed without its answer has it in its own detail.
  for (const [index, turn] of turns.entries()) {
    const answered =
      (Array.isArray(turn.response_messages) && turn.response_messages.length > 0) ||
      (Array.isArray(turn.qwen_response_messages) && turn.qwen_response_messages.length > 0);
    const requestId = typeof turn.req_id === "string" ? turn.req_id : "";

    if (!answered && requestId) {
      try {
        turns[index] = {
          ...turn,
          ...(await fetchQianwen(client, "/api/v1/session/req/detail", {
            session_id: id,
            req_id: requestId,
          })),
        };
      } catch (error) {
        devWarn("AI Exporter: a Qianwen answer couldn't be loaded", error);
      }
    }
  }

  return toExportMessages(convertQianwenTurns(turns), downloadImagesLocally);
}

async function loadYuanbaoConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const conversation = requestedId
    ? { agentId: getYuanbaoAgentId(window.location.pathname), conversationId: requestedId }
    : getYuanbaoConversation(window.location.pathname);

  if (!conversation) {
    throw missingConversationId("Yuanbao");
  }

  const convs: Record<string, unknown>[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_THREAD_PAGES; page++) {
    const parsed = parseYuanbaoDetailPage(
      unwrapYuanbao(
        await fetchSiteJson("Yuanbao", YUANBAO_DETAIL_PATH, {
          method: "POST",
          body: yuanbaoDetailBody(conversation.agentId, conversation.conversationId, offset),
        }),
      ),
      offset,
    );

    convs.push(...parsed.convs);
    reportProgress(convs.length);

    if (parsed.nextOffset === null) {
      break;
    }

    offset = parsed.nextOffset;
  }

  return toExportMessages(convertYuanbaoConversation(convs), downloadImagesLocally);
}

function copilotRequestHeaders(): Record<string, string> {
  const token = readCopilotToken(storedEntries());

  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function loadCopilotConversation(
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const id = requestedId ?? getCopilotConversationId(window.location.pathname);

  if (!id) {
    throw missingConversationId("Copilot");
  }

  const data = await fetchSiteJson("Copilot", buildCopilotHistoryPath(id), {
    headers: copilotRequestHeaders(),
  });

  return toExportMessages(convertCopilotHistory(data), downloadImagesLocally);
}

/* Le Chat, Meta AI, AI Mode, Gemini Enterprise: the conversation the page shows */
async function loadPageConversation(
  site: DomSite,
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  const siteName = NEW_SITE_NAMES[site];

  if (requestedId) {
    throw new Error(`${siteName} chats can only be exported one at a time, from the open chat.`);
  }

  const messages = readDomConversation(site, document);

  if (messages.length === 0) {
    throw new Error(
      `No messages found on this ${siteName} page. Open a chat and wait for it to load, then try again.`,
    );
  }

  return toExportMessages(messages, downloadImagesLocally);
}

function loadNewSiteConversation(
  site: NewSite,
  downloadImagesLocally: boolean,
  requestedId?: string,
): Promise<ConversationLoadResult> {
  switch (site) {
    case "kimi":
      return loadKimiConversation(downloadImagesLocally, requestedId);
    case "doubao":
      return loadDoubaoConversation(downloadImagesLocally, requestedId);
    case "qwen":
      return loadQwenConversation(downloadImagesLocally, requestedId);
    case "zai":
      return loadZaiConversation(downloadImagesLocally, requestedId);
    case "qianwen":
      return loadQianwenConversation(downloadImagesLocally, requestedId);
    case "yuanbao":
      return loadYuanbaoConversation(downloadImagesLocally, requestedId);
    case "copilot":
      return loadCopilotConversation(downloadImagesLocally, requestedId);
    case "mistral":
    case "meta":
    case "aimode":
    case "geminienterprise":
      return loadPageConversation(site, downloadImagesLocally, requestedId);
  }
}

/*
 * ---------------------------------------------------------
 * READY
 * ---------------------------------------------------------
 */

window.postMessage(
  {
    source: "AIExporter",
    type: "READY",
  },
  "*",
);

/*
 * ---------------------------------------------------------
 * CONCURRENCY GUARD
 * ---------------------------------------------------------
 *
 * If popup sends LOAD_CONVERSATION more than once,
 * only one API pagination run is performed.
 */

let inFlightLoad: {
  downloadImagesLocally: boolean;
  conversationId: string | undefined;
  promise: Promise<ConversationLoadResult>;
} | null = null;

function loadEntireConversationSingleFlight(
  downloadImagesLocally: boolean,
  conversationId?: string,
): Promise<ConversationLoadResult> {
  if (inFlightLoad) {
    if (
      inFlightLoad.downloadImagesLocally === downloadImagesLocally &&
      inFlightLoad.conversationId === conversationId
    ) {
      devLog("AI Exporter: reusing the in-progress conversation load");
      return inFlightLoad.promise;
    }

    return inFlightLoad.promise
      .catch(() => undefined)
      .then(() =>
        loadEntireConversationSingleFlight(
          downloadImagesLocally,
          conversationId,
        ),
      );
  }

  const run = loadEntireConversation(
    downloadImagesLocally,
    conversationId,
  ).finally(() => {
    if (inFlightLoad?.promise === run) {
      inFlightLoad = null;
    }
  });

  inFlightLoad = { downloadImagesLocally, conversationId, promise: run };

  return run;
}

/*
 * ---------------------------------------------------------
 * EXPORT SUCCESS OVERLAY
 * ---------------------------------------------------------
 *
 * Injected directly into the ChatGPT/Claude/Gemini page (not the popup),
 * so it stays visible even after the person closes the
 * extension popup - which Chrome does automatically the
 * moment focus moves anywhere outside the popup, including
 * onto the page itself. popup.ts sends a SHOW_EXPORT_SUCCESS
 * message here once a download or GitHub save actually
 * completes; this function builds and shows the overlay.
 *
 * Self-contained: styles are inlined on the injected elements
 * rather than relying on a separate stylesheet, since content
 * scripts don't get a free way to load one without a matching
 * manifest entry, and this way there's no risk of colliding
 * with the site's own page styles.
 */

const EXPORT_SUCCESS_OVERLAY_ID = "ai-exporter-export-success-overlay";

type ExportTheme = "system" | "light" | "dark";

let exportTheme: ExportTheme = "system";

void chrome.storage.sync.get({ theme: "system" }).then((result) => {
  if (result.theme === "light" || result.theme === "dark") {
    exportTheme = result.theme;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync" || !changes.theme) {
    return;
  }

  exportTheme =
    changes.theme.newValue === "light" || changes.theme.newValue === "dark"
      ? changes.theme.newValue
      : "system";
});

const PROJECT_REPOSITORY_URL = "https://github.com/GrantTotinov/AIExporter";
const COFFEE_URL = "https://buymeacoffee.com/granttotinov";
const FEEDBACK_EMAIL = "granttotinov604@gmail.com";
const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/objkcakdcilfaphifjfcgfamlnnbinjc/reviews";
/*
 * addons.mozilla.org resolves an add-on's GUID (the gecko ID
 * in manifest.firefox.json) the same way it resolves its slug.
 */
const FIREFOX_STORE_URL =
  "https://addons.mozilla.org/firefox/addon/gptchatdownloader@granttotinov.com/";
const GITHUB_ISSUES_URL = `${PROJECT_REPOSITORY_URL}/issues`;

/*
 * Extension pages run on moz-extension:// in Firefox and
 * chrome-extension:// everywhere else (Chrome, Edge, Brave...,
 * which all install from the Chrome Web Store).
 */
function isFirefoxExtension(): boolean {
  try {
    return chrome.runtime.getURL("").startsWith("moz-extension:");
  } catch {
    return false;
  }
}

function getExtensionVersion(): string {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return "";
  }
}

/*
 * A ready-to-send email: the subject is filled in, and the
 * version/browser/site go at the bottom so a bug report
 * already says where it happened without the person having
 * to know or look any of it up. Nothing about the chat itself
 * is included.
 */
function buildFeedbackMailto(): string {
  const details = [
    `AI Exporter ${getExtensionVersion()}`.trim(),
    isFirefoxExtension() ? "Firefox" : "Chrome",
    window.location.hostname,
  ].join(" · ");

  const body = `${ct("emailPlaceholder")}\n\n\n\n---\n${details}`;

  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    ct("emailSubject"),
  )}&body=${encodeURIComponent(body)}`;
}

const OVERLAY_ICONS = {
  check:
    '<path d="M20 6 9 17l-5-5"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  heart:
    '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  coffee:
    '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
} as const;

function overlayIcon(name: keyof typeof OVERLAY_ICONS): string {
  return `<svg class="aie-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${OVERLAY_ICONS[name]}</svg>`;
}

/*
 * Scoped under the overlay's ID, and inside the overlay
 * element itself, so it can't leak into (or be overridden by)
 * the site's own styles and is removed together with it.
 */
const OVERLAY_STYLES = `
  #${EXPORT_SUCCESS_OVERLAY_ID} {
    --aie-backdrop: rgba(15, 23, 42, 0.45);
    --aie-surface: #ffffff;
    --aie-soft: #f6f8fa;
    --aie-border: #d8dee4;
    --aie-text: #1f2328;
    --aie-muted: #59636e;
    --aie-success: #1a7f37;
    --aie-success-bg: #dafbe1;
    --aie-primary: #0b7a5e;
    --aie-primary-hover: #096650;
    --aie-on-primary: #ffffff;
    --aie-heart: #cf222e;
    --aie-star: #bf8700;
    --aie-coffee: #b45309;
    --aie-focus: #0969da;

    all: initial;
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: var(--aie-backdrop);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    animation: aie-fade 160ms ease-out;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID}[data-theme="dark"] {
    --aie-backdrop: rgba(1, 4, 9, 0.65);
    --aie-surface: #161b22;
    --aie-soft: #0d1117;
    --aie-border: #30363d;
    --aie-text: #f0f6fc;
    --aie-muted: #9198a1;
    --aie-success: #3fb950;
    --aie-success-bg: rgba(46, 160, 67, 0.15);
    --aie-primary: #238636;
    --aie-primary-hover: #2ea043;
    --aie-heart: #f85149;
    --aie-star: #d29922;
    --aie-coffee: #e3a008;
    --aie-focus: #4493f8;
  }

  @media (prefers-color-scheme: dark) {
    #${EXPORT_SUCCESS_OVERLAY_ID}[data-theme="system"] {
      --aie-backdrop: rgba(1, 4, 9, 0.65);
      --aie-surface: #161b22;
      --aie-soft: #0d1117;
      --aie-border: #30363d;
      --aie-text: #f0f6fc;
      --aie-muted: #9198a1;
      --aie-success: #3fb950;
      --aie-success-bg: rgba(46, 160, 67, 0.15);
      --aie-primary: #238636;
      --aie-primary-hover: #2ea043;
      --aie-heart: #f85149;
      --aie-star: #d29922;
      --aie-coffee: #e3a008;
      --aie-focus: #4493f8;
    }
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} * {
    box-sizing: border-box;
    margin: 0;
    font-family: inherit;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-modal {
    position: relative;
    width: 100%;
    max-width: 400px;
    max-height: calc(100vh - 32px);
    overflow-y: auto;
    padding: 28px 24px 20px;
    border: 1px solid var(--aie-border);
    border-radius: 16px;
    background: var(--aie-surface);
    color: var(--aie-text);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.28);
    text-align: center;
    animation: aie-rise 200ms ease-out;
    outline: none;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-icon {
    width: 16px;
    height: 16px;
    flex: none;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-dismiss {
    position: absolute;
    top: 12px;
    right: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--aie-muted);
    cursor: pointer;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-dismiss:hover {
    background: var(--aie-soft);
    color: var(--aie-text);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    margin-bottom: 14px;
    border-radius: 50%;
    background: var(--aie-success-bg);
    color: var(--aie-success);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-badge .aie-icon {
    width: 26px;
    height: 26px;
    stroke-width: 2.5;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-title {
    font-size: 20px;
    font-weight: 700;
    line-height: 1.3;
    color: var(--aie-text);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-subtitle {
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--aie-muted);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section {
    margin-top: 20px;
    padding: 16px;
    border: 1px solid var(--aie-border);
    border-radius: 12px;
    background: var(--aie-soft);
    text-align: left;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.4;
    color: var(--aie-text);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section-title > span,
  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-button > span {
    display: inline-flex;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section-title .aie-heart {
    color: var(--aie-heart);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section-title .aie-mail {
    color: var(--aie-muted);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-section-text {
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.55;
    color: var(--aie-muted);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-button {
    display: inline-flex;
    flex: 1 1 140px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    padding: 9px 12px;
    border: 1px solid var(--aie-border);
    border-radius: 10px;
    background: var(--aie-surface);
    color: var(--aie-text);
    font-size: 13.5px;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
    text-decoration: none;
    cursor: pointer;
    transition: background-color 120ms ease, border-color 120ms ease;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-button:hover {
    border-color: var(--aie-muted);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-button.aie-primary {
    border-color: var(--aie-primary);
    background: var(--aie-primary);
    color: var(--aie-on-primary);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-button.aie-primary:hover {
    border-color: var(--aie-primary-hover);
    background: var(--aie-primary-hover);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-star {
    color: var(--aie-star);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-coffee {
    color: var(--aie-coffee);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-address {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    margin-top: 8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--aie-text);
    font-size: 13px;
    cursor: pointer;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-address:hover {
    background: var(--aie-surface);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-address-text {
    overflow-wrap: anywhere;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-address .aie-icon {
    width: 14px;
    height: 14px;
    color: var(--aie-muted);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-copied {
    color: var(--aie-success);
    font-weight: 600;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} [hidden] {
    display: none;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-link {
    display: block;
    width: fit-content;
    margin: 4px auto 0;
    font-size: 12.5px;
    color: var(--aie-muted);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-link:hover {
    color: var(--aie-text);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-close {
    width: 100%;
    margin-top: 16px;
    padding: 10px 12px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--aie-muted);
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} .aie-close:hover {
    background: var(--aie-soft);
    color: var(--aie-text);
  }

  #${EXPORT_SUCCESS_OVERLAY_ID} a:focus-visible,
  #${EXPORT_SUCCESS_OVERLAY_ID} button:focus-visible {
    outline: 2px solid var(--aie-focus);
    outline-offset: 2px;
  }

  @keyframes aie-fade {
    from { opacity: 0; }
  }

  @keyframes aie-rise {
    from { opacity: 0; transform: translateY(8px) scale(0.98); }
  }

  @media (prefers-reduced-motion: reduce) {
    #${EXPORT_SUCCESS_OVERLAY_ID},
    #${EXPORT_SUCCESS_OVERLAY_ID} .aie-modal {
      animation: none;
    }
  }
`;

let removeOverlayKeyListener: (() => void) | null = null;

function removeExportSuccessOverlay(): void {
  removeOverlayKeyListener?.();
  removeOverlayKeyListener = null;

  document.getElementById(EXPORT_SUCCESS_OVERLAY_ID)?.remove();
}

function showExportSuccessOverlay(): void {
  /*
   * Only one at a time - if a previous overlay is somehow
   * still around (e.g. rapid repeated exports), replace it
   * rather than stacking.
   */
  removeExportSuccessOverlay();

  const overlay = document.createElement("div");
  overlay.id = EXPORT_SUCCESS_OVERLAY_ID;
  overlay.dataset.theme = exportTheme;

  const storeUrl = isFirefoxExtension() ? FIREFOX_STORE_URL : CHROME_STORE_URL;

  overlay.innerHTML = `
    <style>${OVERLAY_STYLES}</style>
    <div
      class="aie-modal"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-exporter-export-success-title"
      aria-describedby="ai-exporter-export-success-subtitle"
    >
      <button type="button" class="aie-dismiss" data-aie-close aria-label="${ct("close")}">
        ${overlayIcon("close")}
      </button>

      <div class="aie-badge">${overlayIcon("check")}</div>
      <h2 class="aie-title" id="ai-exporter-export-success-title">${ct("title")}</h2>
      <p class="aie-subtitle" id="ai-exporter-export-success-subtitle">${ct("subtitle")}</p>

      <section class="aie-section">
        <p class="aie-section-title">
          <span class="aie-heart">${overlayIcon("heart")}</span>
          ${ct("freeTitle")}
        </p>
        <p class="aie-section-text">${ct("freeText")}</p>
        <div class="aie-row">
          <a class="aie-button" data-aie-link="review" href="${storeUrl}" target="_blank" rel="noopener noreferrer">
            <span class="aie-star">${overlayIcon("star")}</span>
            ${ct("review")}
          </a>
          <a class="aie-button" data-aie-link="coffee" href="${COFFEE_URL}" target="_blank" rel="noopener noreferrer">
            <span class="aie-coffee">${overlayIcon("coffee")}</span>
            ${ct("coffee")}
          </a>
        </div>
      </section>

      <section class="aie-section">
        <p class="aie-section-title">
          <span class="aie-mail">${overlayIcon("mail")}</span>
          ${ct("feedbackTitle")}
        </p>
        <p class="aie-section-text">${ct("feedbackText")}</p>
        <div class="aie-row">
          <a class="aie-button aie-primary" data-aie-link="email" href="${buildFeedbackMailto()}">
            ${overlayIcon("mail")}
            ${ct("writeToMe")}
          </a>
        </div>
        <button type="button" class="aie-address" data-aie-copy aria-label="${ct("copyEmail")}" title="${ct("copyEmail")}">
          <span class="aie-address-text">${FEEDBACK_EMAIL}</span>
          ${overlayIcon("copy")}
          <span class="aie-copied" hidden>${ct("copied")}</span>
        </button>
        <a class="aie-link" data-aie-link="github" href="${GITHUB_ISSUES_URL}" target="_blank" rel="noopener noreferrer">
          ${ct("github")}
        </a>
      </section>

      <button type="button" class="aie-close" id="ai-exporter-export-success-close" data-aie-close>
        ${ct("close")}
      </button>
    </div>
  `;

  document.body.appendChild(overlay);

  for (const button of overlay.querySelectorAll("[data-aie-close]")) {
    button.addEventListener("click", removeExportSuccessOverlay);
  }

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      removeExportSuccessOverlay();
    }
  });

  /*
   * Close on Escape too, matching standard modal behavior.
   * Removed together with the overlay however it's closed, so
   * repeated exports don't stack up listeners.
   */
  const handleEscape = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      removeExportSuccessOverlay();
    }
  };

  document.addEventListener("keydown", handleEscape);
  removeOverlayKeyListener = () =>
    document.removeEventListener("keydown", handleEscape);

  const copyButton = overlay.querySelector<HTMLButtonElement>("[data-aie-copy]");

  copyButton?.addEventListener("click", () => {
    void navigator.clipboard
      ?.writeText(FEEDBACK_EMAIL)
      .then(() => {
        const copied = copyButton.querySelector<HTMLElement>(".aie-copied");

        if (copied) {
          copied.hidden = false;
          window.setTimeout(() => {
            copied.hidden = true;
          }, 2000);
        }
      })
      .catch(() => undefined);
  });

  /*
   * Focus the dialog itself rather than one of its buttons, so
   * keyboard and screen reader users land inside it without a
   * focus ring appearing on a button nobody chose yet.
   */
  overlay
    .querySelector<HTMLElement>(".aie-modal")
    ?.focus({ preventScroll: true });
}

/*
 * ---------------------------------------------------------
 * TOAST
 * ---------------------------------------------------------
 *
 * A short note in the corner of the page about a keyboard
 * shortcut's work: background.ts copies the chat without opening
 * the popup, so the page is where it says "Copying…" and then
 * "Copied". The text comes translated already (SHOW_TOAST) and is
 * shown as text, never as markup. Styled like the success overlay:
 * scoped under its ID, with every inherited style reset.
 */
const TOAST_ID = "ai-exporter-toast";
const TOAST_MS = 3500;
const ERROR_TOAST_MS = 7000;
/* Work in progress gives way to its outcome, or else goes after this */
const INFO_TOAST_MS = 120_000;
const MAX_TOAST_LENGTH = 300;

const TOAST_STYLES = `
  #${TOAST_ID} {
    all: initial;
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 2147483647;
    box-sizing: border-box;
    max-width: min(420px, calc(100vw - 40px));
    padding: 12px 16px;
    border-radius: 10px;
    background: #1f2328;
    color: #ffffff;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.28);
    font: 500 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    overflow-wrap: anywhere;
  }
  #${TOAST_ID}[data-tone="success"] { background: #116329; }
  #${TOAST_ID}[data-tone="error"] { background: #a40e26; }
`;

let toastTimer: number | undefined;

function showToast(text: string, tone: "info" | "success" | "error"): void {
  let toast = document.getElementById(TOAST_ID);

  if (!toast) {
    toast = document.createElement("div");
    toast.id = TOAST_ID;

    const style = document.createElement("style");
    style.textContent = TOAST_STYLES;

    const message = document.createElement("span");
    message.className = "aie-toast-text";

    toast.append(style, message);
    document.body.appendChild(toast);
  }

  toast.dataset.tone = tone;
  toast.setAttribute("role", tone === "error" ? "alert" : "status");

  const message = toast.querySelector<HTMLElement>(".aie-toast-text");

  if (message) {
    message.textContent = text.slice(0, MAX_TOAST_LENGTH);
  }

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(
    () => document.getElementById(TOAST_ID)?.remove(),
    tone === "info" ? INFO_TOAST_MS : tone === "error" ? ERROR_TOAST_MS : TOAST_MS,
  );
}

chrome.runtime.onMessage.addListener(
  (message: { type: string; text?: unknown; tone?: unknown }, _sender, sendResponse) => {
    if (message.type !== "SHOW_TOAST" || typeof message.text !== "string") {
      return false;
    }

    showToast(
      message.text,
      message.tone === "error" || message.tone === "info" ? message.tone : "success",
    );
    sendResponse({ ok: true });

    return false;
  },
);

/*
 * ---------------------------------------------------------
 * LIST CONVERSATIONS
 * ---------------------------------------------------------
 *
 * The person's conversations for the bulk export page, a page
 * at a time, newest first - from the list API the sidebar itself
 * uses, since the sidebar only renders the chats scrolled into
 * view. The page asks for one page after another and shows each
 * as it arrives: a big account has thousands of chats, and the
 * recent ones people usually want come first.
 *
 * `cursor` is opaque to the page: null for the first page, then
 * whatever the previous answer's nextCursor was (null at the
 * end). Its form depends on the site.
 */

const LIST_PAGE_SIZE = 100;
const PROJECT_LIST_PAGE_SIZE = 50;

/*
 * Where ChatGPT's list has got to. The sidebar's list leaves out
 * the archived chats and the ones in projects, so they come after
 * it: the archived chats, then the projects, then each project's
 * chats.
 */
type ChatGptListPosition =
  | { list: "chats" | "archived"; offset: number }
  | { list: "projects"; cursor: string | null }
  | { list: "project"; index: number; cursor: string | null };

/* The projects being listed, found after the archived chats. */
let chatGptListProjects: string[] = [];

async function listChatGptStep(position: ChatGptListPosition): Promise<{
  conversations: Omit<ConversationSummary, "url">[];
  next: ChatGptListPosition | null;
}> {
  if (position.list === "projects") {
    if (position.cursor === null) {
      chatGptListProjects = [];
    }

    const page = parseChatGptProjectList(
      await fetchChatGptList({
        list: "projects",
        cursor: position.cursor,
        limit: PROJECT_LIST_PAGE_SIZE,
      }),
    );
    // A page with no new project means a cursor that goes nowhere.
    const found = page.ids.filter((id) => !chatGptListProjects.includes(id));

    chatGptListProjects.push(...found);

    return {
      conversations: [],
      next:
        page.cursor && found.length > 0
          ? { list: "projects", cursor: page.cursor }
          : { list: "project", index: 0, cursor: null },
    };
  }

  if (position.list === "project") {
    const projectId = chatGptListProjects[position.index];

    if (!projectId) {
      return { conversations: [], next: null };
    }

    const page = parseChatGptConversationList(
      await fetchChatGptList({
        list: "project",
        projectId,
        cursor: position.cursor,
        limit: PROJECT_LIST_PAGE_SIZE,
      }),
    );

    return {
      conversations: page.conversations,
      next:
        page.cursor && page.conversations.length > 0
          ? { ...position, cursor: page.cursor }
          : { list: "project", index: position.index + 1, cursor: null },
    };
  }

  const page = parseChatGptConversationList(
    await fetchChatGptList({
      list: position.list,
      offset: position.offset,
      limit: LIST_PAGE_SIZE,
    }),
  );
  const offset = position.offset + page.conversations.length;
  /*
   * ChatGPT may answer with fewer chats than asked for and still
   * have more, so the total decides when it's over; without one,
   * a short page does.
   */
  const done =
    page.conversations.length === 0 ||
    (page.total !== null
      ? offset >= page.total
      : page.conversations.length < LIST_PAGE_SIZE);

  return {
    conversations: page.conversations,
    next: !done
      ? { list: position.list, offset }
      : position.list === "chats"
        ? { list: "archived", offset: 0 }
        : { list: "projects", cursor: null },
  };
}

async function listChatGptPage(
  cursor: string | null,
): Promise<ConversationListPage> {
  await waitForBridge();

  let position: ChatGptListPosition | null = cursor
    ? (JSON.parse(cursor) as ChatGptListPosition)
    : { list: "chats", offset: 0 };
  let conversations: Omit<ConversationSummary, "url">[] = [];

  /*
   * A step without chats - no archived ones, the project list, an
   * empty project - goes straight on to the next: the pages that
   * ask for these stop at an empty one.
   */
  while (position && conversations.length === 0) {
    ({ conversations, next: position } = await listChatGptStep(position));
  }

  return {
    conversations: conversations.map((conversation) => ({
      ...conversation,
      url: `${window.location.origin}/c/${conversation.id}`,
    })),
    nextCursor: position ? JSON.stringify(position) : null,
  };
}

/* The organizations being listed, resolved on the first page. */
let claudeListOrganizations: string[] = [];

async function listClaudePage(
  cursor: string | null,
): Promise<ConversationListPage> {
  if (cursor === null) {
    const lastActive = getClaudeOrganizationIdFromCookie(document.cookie);

    if (lastActive) {
      claudeListOrganizations = [lastActive];
    } else {
      const response = await fetchClaudeApi("/api/organizations");

      if (!response.ok) {
        throw new Error(`Claude API request failed: ${response.status}`);
      }

      claudeListOrganizations = getClaudeChatOrganizationIds(
        await response.json(),
      );
    }
  }

  const position = cursor
    ? (JSON.parse(cursor) as { organization: number; offset: number })
    : { organization: 0, offset: 0 };
  const organizationId = claudeListOrganizations[position.organization];

  if (!organizationId) {
    return { conversations: [], nextCursor: null };
  }

  const response = await fetchClaudeApi(
    buildClaudeConversationListPath(
      organizationId,
      LIST_PAGE_SIZE,
      position.offset,
    ),
  );

  if (!response.ok) {
    throw new Error(`Claude API request failed: ${response.status}`);
  }

  const page = parseClaudeConversationList(await response.json());
  const next =
    page.length < LIST_PAGE_SIZE
      ? { organization: position.organization + 1, offset: 0 }
      : { organization: position.organization, offset: position.offset + page.length };

  return {
    conversations: page.map((conversation) => ({
      ...conversation,
      url: `${window.location.origin}/chat/${conversation.id}`,
    })),
    nextCursor:
      next.organization < claudeListOrganizations.length
        ? JSON.stringify(next)
        : null,
  };
}

/* The tokens the list requests carry, read on the first page. */
let geminiListTokens: GeminiPageTokens | null = null;
let geminiListRequestId = 10000 + Math.floor(Math.random() * 90000);

async function listGeminiPage(
  cursor: string | null,
): Promise<ConversationListPage> {
  const accountPrefix = getGeminiAccountPrefix(window.location.pathname);

  if (cursor === null || !geminiListTokens) {
    geminiListTokens =
      readGeminiTokensFromPage() ?? (await fetchGeminiTokens(accountPrefix));
  }

  // Pinned chats first, like the sidebar shows them.
  const position = cursor
    ? (JSON.parse(cursor) as { pinned: boolean; token: string | null })
    : { pinned: true, token: null };

  const fetchPage = (tokens: GeminiPageTokens): Promise<Response> => {
    const request = buildGeminiListRequest({
      tokens,
      accountPrefix,
      sourcePath: `${accountPrefix}/app`,
      requestId: geminiListRequestId,
      pinned: position.pinned,
      pageSize: 50,
      cursor: position.token,
    });

    geminiListRequestId += 100000;

    return fetch(new URL(request.path, window.location.origin), {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "X-Same-Domain": "1",
      },
      body: request.body,
    });
  };

  let response = await fetchPage(geminiListTokens);

  // The page's tokens expire when a tab stays open for long.
  if (!response.ok) {
    geminiListTokens = await fetchGeminiTokens(accountPrefix);
    response = await fetchPage(geminiListTokens);
  }

  if (!response.ok) {
    throw new Error(`Gemini request failed: ${response.status}`);
  }

  const result = parseGeminiConversationList(await response.text());
  const next =
    result.nextCursor && result.nextCursor !== position.token
      ? { pinned: position.pinned, token: result.nextCursor }
      : position.pinned
        ? { pinned: false, token: null }
        : null;

  return {
    conversations: result.conversations.map((conversation) => ({
      id: conversation.id,
      title: conversation.title,
      url: `${window.location.origin}${accountPrefix}/app/${conversation.id}`,
      createdAt: null,
      updatedAt: conversation.updatedAt,
    })),
    nextCursor: next ? JSON.stringify(next) : null,
  };
}

/*
 * The chats the sidebar has rendered: what's left when a site's
 * list API can't be read. Only titles and links - no dates - and
 * only as many as the sidebar has loaded.
 */
/* DeepSeek's sidebar, fifty chats a page, pinned ones first */
async function listDeepSeekPage(
  cursor: string | null,
): Promise<ConversationListPage> {
  const position = cursor ? (JSON.parse(cursor) as DeepSeekListCursor) : null;
  const page = parseDeepSeekSessionList(
    unwrapDeepSeekResponse(
      await fetchSiteJson("DeepSeek", buildDeepSeekListPath(50, position), {
        headers: deepSeekRequestHeaders(),
      }),
    ),
  );

  return {
    conversations: page.conversations.map((conversation) => ({
      ...conversation,
      url: `${window.location.origin}/a/chat/s/${conversation.id}`,
    })),
    nextCursor: page.nextCursor ? JSON.stringify(page.nextCursor) : null,
  };
}

async function listGrokPage(cursor: string | null): Promise<ConversationListPage> {
  const page = parseGrokConversationList(
    await fetchSiteJson("Grok", buildGrokListPath(60, cursor)),
  );

  return {
    conversations: page.conversations.map((conversation) => ({
      ...conversation,
      url: `${window.location.origin}/c/${conversation.id}`,
    })),
    nextCursor: page.nextCursor,
  };
}

/*
 * Perplexity's library, newest first. Each thread is exported by
 * its uuid, which /rest/thread/ takes like the slug its page has.
 */
const PERPLEXITY_LIST_PAGE_SIZE = 50;

async function listPerplexityPage(
  cursor: string | null,
): Promise<ConversationListPage> {
  const offset = cursor === null ? 0 : Number(cursor);
  const request = buildPerplexityListRequest(PERPLEXITY_LIST_PAGE_SIZE, offset);
  const threads = parsePerplexityThreadList(
    await fetchSiteJson("Perplexity", request.path, {
      method: "POST",
      body: request.body,
      headers: PERPLEXITY_HEADERS,
    }),
  );

  return {
    conversations: threads.map((thread) => ({
      id: thread.id,
      title: thread.title,
      url: `${window.location.origin}/search/${encodeURIComponent(thread.slug)}`,
      createdAt: null,
      updatedAt: thread.updatedAt,
    })),
    nextCursor:
      threads.length >= PERPLEXITY_LIST_PAGE_SIZE
        ? String(offset + threads.length)
        : null,
  };
}

/*
 * The lists of the sites added in 2.4, for "Save many chats" (Le
 * Chat and Meta AI have none: only their open chat can be read).
 */
function newSitePage(
  page: SiteConversationPage,
  path: (id: string) => string,
): ConversationListPage {
  return {
    conversations: page.conversations.map((conversation) => ({
      ...conversation,
      url: `${window.location.origin}${path(conversation.id)}`,
    })),
    nextCursor: page.nextCursor,
  };
}

async function listNewSitePage(
  site: NewSite,
  cursor: string | null,
): Promise<ConversationListPage> {
  switch (site) {
    case "kimi":
      return newSitePage(
        parseKimiConversationList(
          await fetchSiteJson("Kimi", KIMI_LIST_PATH, {
            method: "POST",
            body: kimiListBody(cursor),
            headers: kimiRequestHeaders(),
          }),
        ),
        (id) => `/chat/${id}`,
      );
    case "doubao":
      return newSitePage(
        parseDoubaoConversationList(
          await fetchSiteJson("Doubao", `${DOUBAO_LIST_PATH}${doubaoRequestQuery()}`, {
            method: "POST",
            body: doubaoListBody(cursor, newRequestId()),
            headers: DOUBAO_HEADERS,
          }),
        ),
        (id) => `/chat/${id}`,
      );
    case "qwen":
      return newSitePage(
        parseQwenConversationList(
          await fetchSiteJson("Qwen", buildQwenListPath(cursor), { headers: QWEN_HEADERS }),
          cursor,
        ),
        (id) => `/c/${id}`,
      );
    case "zai":
      return newSitePage(
        parseZaiConversationList(
          await fetchSiteJson("Z.ai", buildZaiListPath(cursor), { headers: zaiRequestHeaders() }),
          cursor,
        ),
        (id) => `/c/${id}`,
      );
    case "qianwen": {
      const client = qianwenClient();

      return newSitePage(
        parseQianwenConversationList(
          await fetchQianwen(client, "/api/v2/session/page/list", {}, qianwenListBody(cursor)),
        ),
        (id) => `/chat/${id}`,
      );
    }
    case "yuanbao": {
      const agentId = getYuanbaoAgentId(window.location.pathname);

      return newSitePage(
        parseYuanbaoConversationList(
          unwrapYuanbao(
            await fetchSiteJson("Yuanbao", YUANBAO_LIST_PATH, {
              method: "POST",
              body: yuanbaoListBody(agentId, cursor),
            }),
          ),
          cursor,
        ),
        (id) => `/chat/${agentId}/${id}`,
      );
    }
    case "copilot":
      return newSitePage(
        parseCopilotConversationList(
          await fetchSiteJson("Copilot", buildCopilotListPath(cursor), {
            headers: copilotRequestHeaders(),
          }),
        ),
        (id) => `/chats/${id}`,
      );
    case "mistral":
    case "meta":
    case "aimode":
    case "geminienterprise":
      throw new Error(
        `${NEW_SITE_NAMES[site]} chats can only be exported one at a time, from the open chat.`,
      );
  }
}

/*
 * The conversation id a sidebar link's path names, for the
 * site this page is on.
 */
function conversationIdFromPath(pathname: string): string | null {
  switch (NEW_SITE) {
    case "kimi":
      return getKimiConversationId(pathname);
    case "doubao":
      return getDoubaoConversationId(pathname);
    case "qwen":
    case "zai":
      return getQwenConversationId(pathname);
    case "qianwen":
      return getQianwenConversationId(pathname);
    case "yuanbao":
      return getYuanbaoConversationId(pathname);
    case "copilot":
      return getCopilotConversationId(pathname);
    case "mistral":
    case "meta":
    case "aimode":
    case "geminienterprise":
      return null;
  }

  if (IS_CLAUDE_SITE) {
    return getClaudeConversationId(pathname);
  }

  if (IS_GEMINI_SITE) {
    return getGeminiConversationId(pathname);
  }

  if (IS_DEEPSEEK_SITE) {
    return getDeepSeekConversationId(pathname);
  }

  if (IS_GROK_SITE) {
    return getGrokConversationId(pathname);
  }

  if (IS_PERPLEXITY_SITE) {
    // Only a slug LOAD_CONVERSATION accepts as an id
    const slug = getPerplexityThreadSlug(pathname);

    return slug && /^[A-Za-z0-9_-]{1,128}$/.test(slug) ? slug : null;
  }

  return (
    pathname.match(/^\/(?:g\/[^/]+\/)?c\/([0-9a-f-]{36})\/?$/i)?.[1] ?? null
  );
}

function scrapeSidebarConversations(): ConversationSummary[] {
  const found = new Map<string, ConversationSummary>();
  const idFromPath = conversationIdFromPath;

  for (const link of Array.from(document.querySelectorAll("a[href]"))) {
    const url = new URL((link as HTMLAnchorElement).href, window.location.href);
    const id =
      url.origin === window.location.origin ? idFromPath(url.pathname) : null;
    const title = (link.textContent ?? "").replace(/\s+/g, " ").trim();

    if (id && !found.has(id)) {
      found.set(id, {
        id,
        title,
        url: url.origin + url.pathname,
        createdAt: null,
        updatedAt: null,
      });
    }
  }

  return [...found.values()];
}

async function listConversationsPage(
  cursor: string | null,
): Promise<ConversationListPage> {
  const started = Date.now();

  try {
    const page = IS_CLAUDE_SITE
      ? await listClaudePage(cursor)
      : IS_GEMINI_SITE
        ? await listGeminiPage(cursor)
        : IS_DEEPSEEK_SITE
          ? await listDeepSeekPage(cursor)
          : IS_GROK_SITE
            ? await listGrokPage(cursor)
            : IS_PERPLEXITY_SITE
              ? await listPerplexityPage(cursor)
              : NEW_SITE
                ? await listNewSitePage(NEW_SITE, cursor)
                : await listChatGptPage(cursor);

    devLog(
      `AI Exporter: listed ${page.conversations.length} chats in ${Date.now() - started} ms`,
    );

    return page;
  } catch (error) {
    devWarn("AI Exporter: conversation list API failed", error);

    // Only a failed first page falls back to the sidebar's links.
    const scraped = cursor === null ? scrapeSidebarConversations() : [];

    if (scraped.length === 0) {
      throw error;
    }

    return { conversations: scraped, nextCursor: null };
  }
}

chrome.runtime.onMessage.addListener(
  (message: { type: string; cursor?: unknown }, _sender, sendResponse) => {
    if (message.type !== "LIST_CONVERSATIONS_PAGE") {
      return false;
    }

    const cursor =
      typeof message.cursor === "string" && message.cursor.length <= 4096
        ? message.cursor
        : null;

    listConversationsPage(cursor)
      .then((data) => sendResponse({ success: true, data }))
      .catch((error: unknown) =>
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : String(error),
        }),
      );

    return true;
  },
);

/*
 * ---------------------------------------------------------
 * CHROME MESSAGE HANDLER
 * ---------------------------------------------------------
 */

chrome.runtime.onMessage.addListener(
  (
    message: {
      type: string;
      downloadImagesLocally?: boolean;
      conversationId?: unknown;
    },
    _sender,
    sendResponse,
  ) => {
    if (message.type !== "LOAD_CONVERSATION") {
      return false;
    }

    devLog("AI Exporter: LOAD_CONVERSATION received");

    const conversationId =
      typeof message.conversationId === "string" &&
      /^[A-Za-z0-9_-]{1,128}$/.test(message.conversationId)
        ? message.conversationId
        : undefined;

    loadEntireConversationSingleFlight(
      message.downloadImagesLocally === true,
      conversationId,
    )
      .then((result) => {
        devLog("AI Exporter: sending conversation", result);

        sendResponse({
          success: true,
          data: result,
        });
      })
      .catch((error) => {
        devError("AI Exporter: failed to load conversation", error);

        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : String(error),
        });
      });

    /*
     * Keep the Chrome message channel open while
     * the asynchronous operation is running.
     */
    return true;
  },
);

/*
 * The popup and the "Save many chats" page ask before talking to
 * a tab: one opened before AI Exporter was installed or updated
 * has no content script to answer, and only a reload brings one
 * in. The site lets the bulk page check that a tab it lost for a
 * moment still shows the same site.
 */
chrome.runtime.onMessage.addListener(
  (message: { type: string }, _sender, sendResponse) => {
    if (message.type !== "AIEXPORTER_PING") {
      return false;
    }

    sendResponse({ ok: true, host: window.location.hostname });

    return false;
  },
);

/*
 * SHOW_EXPORT_SUCCESS is sent by popup.ts once a download or
 * GitHub save has actually completed (see background.ts's
 * chrome.downloads.onChanged tracking for downloads, and the
 * GitHub save response handler for repo saves). Shown here in
 * the page itself, not the popup, so it stays visible even if
 * the popup has already closed by the time the download
 * finishes - which Chrome does automatically as soon as focus
 * leaves the popup, including a native Save As dialog opening.
 */
chrome.runtime.onMessage.addListener((message: { type: string }) => {
  if (message.type !== "SHOW_EXPORT_SUCCESS") {
    return false;
  }

  showExportSuccessOverlay();

  return false;
});

/*
 * A chat site's page has opened: an automatic backup that's due
 * runs now rather than at its next check (see AUTOMATIC BACKUP in
 * background.ts).
 */
void Promise.resolve(
  chrome.runtime.sendMessage({ type: "AIEXPORTER_PAGE_OPENED" }),
).catch(() => undefined);
