// @vitest-environment jsdom
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import POPUP_HTML from "../public/popup.html?raw";
import en from "../src/locales/en.json";
import { installFakeIndexedDb } from "./fake-indexeddb";
import { fakeDrive } from "./fake-drive";

const { buildPdfBlob } = vi.hoisted(() => ({
  buildPdfBlob: vi.fn(
    async () => new Blob(["%PDF-1.7"], { type: "application/pdf" }),
  ),
}));

vi.mock("../src/pdf-export.ts", () => ({ buildPdfBlob }));

const POPUP_BODY = POPUP_HTML.slice(
  POPUP_HTML.indexOf("<body>") + "<body>".length,
  POPUP_HTML.indexOf("</body>"),
);

const UUID = "0b2f7a52-1c3d-4e5f-8a9b-0c1d2e3f4a5b";
const CHATGPT_TAB = {
  id: 7,
  url: `https://chatgpt.com/c/${UUID}`,
  title: "Trip ideas - ChatGPT",
};

const MESSAGES = [
  {
    id: "1",
    role: "user",
    order: 0,
    content: "Where should I go in **April**?",
  },
  {
    id: "2",
    role: "assistant",
    order: 1,
    content: "## Japan\n\nSee the [cherry blossoms](https://example.com/sakura).",
  },
  { id: "3", role: "user", order: 2, content: "Thanks!" },
];

type Response = { success: boolean; data?: unknown; error?: string };

let syncStore: Record<string, unknown> = {};
let localStore: Record<string, unknown> = {};
let activeTab: typeof CHATGPT_TAB | { id: number; url: string; title: string };
let conversation: Response | Promise<Response>;
let githubStatus: Response;
let githubRepos: Response;
let notionStatus: Response;
let notionPages: Response;
/* What background.ts answers a download */
let downloadReply: Response;
/* Whether Google's image server is allowed (see popup.geminiImagesHint) */
let googleImagesAllowed: boolean;
let messageListeners: ((message: unknown) => void)[] = [];
/* Whether the tab has a content script to answer the popup */
let contentScriptReady: boolean;
/*
 * The page reloads as the chat is asked for: it loses its content
 * script, and the reloaded page has one again half a second later.
 */
let reloadOnLoad: boolean;

const NO_RECEIVER = "Could not establish connection. Receiving end does not exist.";

const tabsSendMessage = vi.fn(
  async (_tabId: number, message: { type: string }) => {
    if (!contentScriptReady) {
      throw new Error(NO_RECEIVER);
    }

    if (message.type === "AIEXPORTER_PING") {
      return { ok: true };
    }

    if (message.type === "LOAD_CONVERSATION") {
      if (reloadOnLoad) {
        reloadOnLoad = false;
        contentScriptReady = false;
        setTimeout(() => {
          contentScriptReady = true;
        }, 500);
        throw new Error(NO_RECEIVER);
      }

      return conversation;
    }

    return { success: true };
  },
);

/* The reloaded page has a content script a moment later. */
const tabsReload = vi.fn(async () => {
  setTimeout(() => {
    contentScriptReady = true;
  }, 500);
});

const runtimeSendMessage = vi.fn(
  async (message: { type: string; filename?: string }) => {
    switch (message.type) {
      case "UPDATE_CHECK":
        return {
          success: true,
          data: { state: { latestVersion: "2.3.0", checkedAt: Date.now() } },
        };
      case "GITHUB_GET_STATUS":
        return githubStatus;
      case "GITHUB_LIST_REPOS":
        return githubRepos;
      case "GITHUB_SAVE_FILE":
        return {
          success: true,
          data: {
            htmlUrl: `https://github.com/me/notes/blob/main/exports/${message.filename}`,
          },
        };
      case "NOTION_GET_STATUS":
        return notionStatus;
      case "NOTION_LIST_PAGES":
        return notionPages;
      case "NOTION_SAVE_PAGE":
        return {
          success: true,
          data: { url: "https://www.notion.so/Trip-ideas-0b2f7a52" },
        };
      case "DOWNLOAD_START":
        return downloadReply;
      default:
        return { success: true };
    }
  },
);

const tabsCreate = vi.fn(async () => ({}));
const openOptionsPage = vi.fn();

function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function rows(): HTMLLabelElement[] {
  return Array.from(document.querySelectorAll<HTMLLabelElement>(".message"));
}

function rowCheckbox(index: number): HTMLInputElement {
  return rows()[index].querySelector("input") as HTMLInputElement;
}

function sentMessages(type: string): Record<string, unknown>[] {
  return runtimeSendMessage.mock.calls
    .map(([message]) => message as Record<string, unknown>)
    .filter((message) => message.type === type);
}

function decodeBase64(content: string): string {
  return new TextDecoder().decode(
    Uint8Array.from(atob(content), (char) => char.charCodeAt(0)),
  );
}

async function openPopup(): Promise<void> {
  vi.stubGlobal("chrome", {
    storage: {
      sync: {
        get: vi.fn(async (defaults: Record<string, unknown>) => ({
          ...defaults,
          ...structuredClone(syncStore),
        })),
      },
      local: {
        get: vi.fn(async (key: string) =>
          key in localStore ? { [key]: localStore[key] } : {},
        ),
        set: vi.fn(async (items: Record<string, unknown>) => {
          Object.assign(localStore, items);
        }),
        remove: vi.fn(async (key: string) => {
          delete localStore[key];
        }),
      },
      onChanged: { addListener: vi.fn() },
    },
    runtime: {
      getManifest: () => ({ version: "2.3.0" }),
      getURL: (path: string) => `chrome-extension://test-id/${path}`,
      requestUpdateCheck: vi.fn(),
      sendMessage: runtimeSendMessage,
      onMessage: {
        addListener: (listener: (message: unknown) => void) => {
          messageListeners.push(listener);
        },
      },
      openOptionsPage,
    },
    tabs: {
      query: vi.fn(async () => [activeTab]),
      sendMessage: tabsSendMessage,
      create: tabsCreate,
      reload: tabsReload,
    },
    commands: {
      getAll: vi.fn(async () => [
        { name: "_execute_action", shortcut: "Alt+Shift+E" },
        { name: "copy-chat", shortcut: "Alt+Shift+M" },
      ]),
    },
    i18n: { getUILanguage: () => "en-US" },
    permissions: { contains: vi.fn(async () => googleImagesAllowed) },
  });

  document.body.innerHTML = POPUP_BODY;
  document.body.className = "";

  vi.resetModules();
  await import("../src/popup.ts");

  await vi.waitFor(() => {
    expect(byId("chat-card").dataset.state).not.toBe("loading");
    expect(byId("update-status-text").textContent).toBe(
      en["popup.update.upToDate"],
    );
  });
}

async function openExportScreen(): Promise<void> {
  byId<HTMLButtonElement>("export").click();

  await vi.waitFor(() => {
    expect(byId("export-view").hidden).toBe(false);
  });
}

async function openNotionScreen(): Promise<void> {
  await openExportScreen();
  byId<HTMLButtonElement>("selector-notion-button").click();

  await vi.waitFor(() => {
    expect(byId("notion-view").hidden).toBe(false);
    expect(
      !byId("notion-form").hidden || byId("notion-state-spinner").hidden,
    ).toBe(true);
  });
}

async function openGithubScreen(): Promise<void> {
  await openExportScreen();
  byId<HTMLButtonElement>("selector-github-button").click();

  /* Loaded: either the repo picker or a message instead of it */
  await vi.waitFor(() => {
    expect(byId("github-view").hidden).toBe(false);
    expect(
      !byId("github-form").hidden || byId("github-state-spinner").hidden,
    ).toBe(true);
  });
}

beforeAll(() => {
  /* jsdom has no modal dialogs */
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  syncStore = {};
  localStore = {};
  activeTab = { ...CHATGPT_TAB };
  conversation = { success: true, data: { messages: MESSAGES, images: [] } };
  githubStatus = { success: true, data: { connected: true, login: "me" } };
  githubRepos = {
    success: true,
    data: [
      { full_name: "me/blog", private: false },
      { full_name: "me/notes", private: true },
    ],
  };
  notionStatus = {
    success: true,
    data: { connected: true, workspaceName: "Home" },
  };
  notionPages = {
    success: true,
    data: [
      { id: "page-trips", title: "Trips" },
      { id: "page-notes", title: "Notes", icon: "N" },
    ],
  };
  messageListeners = [];
  contentScriptReady = true;
  reloadOnLoad = false;
  downloadReply = { success: true, data: { downloadId: 1 } };
  googleImagesAllowed = false;
  installFakeIndexedDb();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("popup: the current chat", () => {
  it("names the conversation the buttons will save", async () => {
    await openPopup();

    expect(byId("chat-card").dataset.state).toBe("ready");
    expect(byId("chat-site-label").textContent).toBe("ChatGPT chat");
    expect(byId("chat-title").textContent).toBe("Trip ideas");
    expect(byId<HTMLButtonElement>("export").disabled).toBe(false);
    expect(byId<HTMLButtonElement>("copy").disabled).toBe(false);
  });

  it("calls a chat without a title yet untitled", async () => {
    activeTab = {
      id: 7,
      url: "https://gemini.google.com/app/e87b6c6ac16404a5",
      title: "Google Gemini",
    };

    await openPopup();

    expect(byId("chat-site-label").textContent).toBe("Gemini chat");
    expect(byId("chat-title").textContent).toBe(en["popup.chat.untitled"]);
  });

  it("asks for a conversation on the chat sites' other pages", async () => {
    activeTab = { id: 7, url: "https://claude.ai/new", title: "Claude" };

    await openPopup();

    expect(byId("chat-card").dataset.state).toBe("open-chat");
    expect(byId("chat-open-hint").hidden).toBe(false);
    expect(byId("chat-open-text").textContent).toContain("Claude");
    expect(byId<HTMLButtonElement>("export").disabled).toBe(true);
    expect(byId<HTMLButtonElement>("copy").disabled).toBe(true);
  });

  it("explains what to do on other sites and links to the chat sites", async () => {
    activeTab = { id: 7, url: "https://example.com/", title: "Example" };

    await openPopup();

    expect(byId("chat-card").dataset.state).toBe("unsupported");
    expect(byId("chat-unsupported").hidden).toBe(false);
    expect(byId<HTMLButtonElement>("export").disabled).toBe(true);

    const gemini = document.querySelector<HTMLButtonElement>(
      '[data-site-name="Gemini"]',
    )!;

    expect(gemini.getAttribute("aria-label")).toBe("Open Gemini");

    gemini.click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: "https://gemini.google.com/",
    });
  });

  it("opens the settings", async () => {
    await openPopup();

    byId<HTMLButtonElement>("options-link").click();

    expect(openOptionsPage).toHaveBeenCalled();
  });
});

describe("popup: reaching the chat's tab", () => {
  const DEEPSEEK_TAB = {
    id: 9,
    url: "https://chat.deepseek.com/a/chat/s/abc123",
    title: "Rice - DeepSeek",
  };

  /* The messages the popup sent to the tab, in order */
  function tabCalls(): string[] {
    return tabsSendMessage.mock.calls.map(
      ([, message]) => (message as { type: string }).type,
    );
  }

  function exportDescription(): string {
    return byId("export").querySelector(".action-desc")?.textContent ?? "";
  }

  it("names the chat after the site", async () => {
    activeTab = { ...DEEPSEEK_TAB };

    await openPopup();

    expect(byId("chat-card").dataset.state).toBe("ready");
    expect(byId("chat-site-label").textContent).toBe("DeepSeek chat");
    expect(byId("chat-title").textContent).toBe("Rice");
  });

  it.each([
    [`https://chatgpt.com/c/${UUID}`, "Trip ideas - ChatGPT"],
    [`https://claude.ai/chat/${UUID}`, "Trip ideas - Claude"],
    ["https://gemini.google.com/app/e87b6c6ac16404a5", "Trip ideas - Google Gemini"],
    ["https://chat.deepseek.com/a/chat/s/abc123", "Trip ideas - DeepSeek"],
    [`https://grok.com/c/${UUID}`, "Trip ideas - Grok"],
    ["https://www.perplexity.ai/search/trip-ideas-abc", "Trip ideas - Perplexity"],
  ])("asks the content script on %s for the chat right away", async (url, title) => {
    activeTab = { id: 9, url, title };

    await openPopup();
    await openExportScreen();

    expect(tabCalls()).toEqual(["AIEXPORTER_PING", "LOAD_CONVERSATION"]);
    expect(tabsReload).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(3);
  });

  it("reloads a tab that was open before AI Exporter was installed", async () => {
    activeTab = { ...DEEPSEEK_TAB };
    contentScriptReady = false;

    await openPopup();

    vi.useFakeTimers();

    try {
      byId<HTMLButtonElement>("export").click();
      await vi.advanceTimersByTimeAsync(100);

      expect(tabsReload).toHaveBeenCalledWith(9);
      expect(exportDescription()).toBe(
        en["popup.loading.reconnecting"].replace("{{site}}", "DeepSeek"),
      );

      await vi.advanceTimersByTimeAsync(5000);
    } finally {
      vi.useRealTimers();
    }

    await vi.waitFor(() => {
      expect(byId("export-view").hidden).toBe(false);
    });
    expect(tabsReload).toHaveBeenCalledTimes(1);
    expect(tabCalls()).toEqual([
      "AIEXPORTER_PING",
      "AIEXPORTER_PING",
      "LOAD_CONVERSATION",
    ]);
    expect(rows()).toHaveLength(3);
  });

  it("waits for a page that reloaded in between, without reloading the tab", async () => {
    activeTab = {
      id: 9,
      url: "https://www.perplexity.ai/search/rice-abc",
      title: "Rice - Perplexity",
    };
    reloadOnLoad = true;

    await openPopup();

    vi.useFakeTimers();

    try {
      byId<HTMLButtonElement>("export").click();
      await vi.advanceTimersByTimeAsync(3000);
    } finally {
      vi.useRealTimers();
    }

    await vi.waitFor(() => {
      expect(byId("export-view").hidden).toBe(false);
    });
    expect(tabsReload).not.toHaveBeenCalled();
    expect(tabCalls().slice(0, 2)).toEqual([
      "AIEXPORTER_PING",
      "LOAD_CONVERSATION",
    ]);
    expect(tabCalls().at(-1)).toBe("LOAD_CONVERSATION");
    expect(rows()).toHaveLength(3);
  });

  it("opens Save many chats next to the tab, which looks after it from there", async () => {
    activeTab = { ...DEEPSEEK_TAB, index: 2 } as typeof activeTab;
    contentScriptReady = false;
    vi.spyOn(window, "close").mockImplementation(() => undefined);

    await openPopup();
    byId<HTMLButtonElement>("bulk-export").click();

    await vi.waitFor(() => {
      expect(tabsCreate).toHaveBeenCalledWith({
        url: "chrome-extension://test-id/bulk.html?tab=9&site=deepseek",
        index: 3,
      });
    });
    expect(tabsSendMessage).not.toHaveBeenCalled();
    expect(tabsReload).not.toHaveBeenCalled();
  });
});

describe("popup: save as a file", () => {
  it("lists the messages as they read, all selected", async () => {
    await openPopup();
    await openExportScreen();

    expect(byId("main-view").hidden).toBe(true);
    expect(document.body.classList.contains("is-full")).toBe(true);
    expect(byId("export-subtitle").textContent).toBe("Trip ideas");
    expect(rows().map((row) => row.querySelector(".message-text")!.textContent))
      .toEqual([
        "YouWhere should I go in April?",
        "ChatGPTJapan\n\nSee the cherry blossoms.",
        "YouThanks!",
      ]);
    expect(rows().every((_, index) => rowCheckbox(index).checked)).toBe(true);
    expect(byId("selector-count").textContent).toBe("3 of 3 selected");
    expect(byId<HTMLInputElement>("selector-select-all").checked).toBe(true);
  });

  it("shows the loading progress on the pressed button", async () => {
    let finishLoading: (response: Response) => void = () => undefined;
    conversation = new Promise((resolve) => {
      finishLoading = resolve;
    });

    await openPopup();

    const exportButton = byId<HTMLButtonElement>("export");
    const description = exportButton.querySelector(".action-desc")!;

    exportButton.click();

    await vi.waitFor(() => {
      expect(exportButton.classList.contains("is-busy")).toBe(true);
    });
    expect(description.textContent).toBe(en["popup.loading.default"]);
    expect(byId<HTMLButtonElement>("copy").disabled).toBe(true);

    for (const listener of messageListeners) {
      listener({ type: "EXPORT_PROGRESS", collected: 42 });
    }

    expect(description.textContent).toBe(
      "Reading the chat… 42 messages so far",
    );

    finishLoading({ success: true, data: { messages: MESSAGES, images: [] } });

    await vi.waitFor(() => {
      expect(byId("export-view").hidden).toBe(false);
    });
    expect(exportButton.classList.contains("is-busy")).toBe(false);
    expect(description.textContent).toBe(en["popup.exportDesc"]);
  });

  it("shows a short error from the chat site as it is", async () => {
    conversation = {
      success: false,
      error: "Sign in to Gemini to export this conversation.",
    };

    await openPopup();
    byId<HTMLButtonElement>("export").click();

    await vi.waitFor(() => {
      expect(byId("toast").classList.contains("is-visible")).toBe(true);
    });
    expect(byId("toast").dataset.tone).toBe("error");
    expect(byId("toast-text").textContent).toBe(
      "Sign in to Gemini to export this conversation.",
    );
    expect(byId("export-view").hidden).toBe(true);
  });

  it("replaces a long technical error with what to do", async () => {
    conversation = {
      success: false,
      error:
        "ChatGPT returned a repeated pagination cursor. Pagination was stopped to prevent an infinite loop.",
    };

    await openPopup();
    byId<HTMLButtonElement>("export").click();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe(
        en["popup.error.loadConversationFailed"],
      );
    });
  });

  it("picks messages with the quick picks and Select all", async () => {
    await openPopup();
    await openExportScreen();

    const selectAll = byId<HTMLInputElement>("selector-select-all");

    byId<HTMLButtonElement>("selector-filter-answers").click();

    expect(rows().map((_, index) => rowCheckbox(index).checked)).toEqual([
      false,
      true,
      false,
    ]);
    expect(byId("selector-count").textContent).toBe("1 of 3 selected");
    expect(selectAll.indeterminate).toBe(true);

    byId<HTMLButtonElement>("selector-filter-invert").click();

    expect(rows().map((_, index) => rowCheckbox(index).checked)).toEqual([
      true,
      false,
      true,
    ]);

    selectAll.click();

    expect(rows().every((_, index) => rowCheckbox(index).checked)).toBe(true);

    selectAll.click();

    expect(rows().some((_, index) => rowCheckbox(index).checked)).toBe(false);
    expect(byId("selector-count").textContent).toBe(
      en["popup.selector.noneSelected"],
    );
    expect(byId<HTMLButtonElement>("selector-export").disabled).toBe(true);
    expect(byId<HTMLButtonElement>("selector-github-button").disabled).toBe(
      true,
    );
  });

  it("ticks a range with Shift+Click", async () => {
    await openPopup();
    await openExportScreen();

    byId<HTMLInputElement>("selector-select-all").click();
    rowCheckbox(0).click();
    rowCheckbox(2).dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        shiftKey: true,
      }),
    );

    expect(rows().map((_, index) => rowCheckbox(index).checked)).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("shows full messages on request", async () => {
    await openPopup();
    await openExportScreen();

    const toggle = byId<HTMLInputElement>("selector-expand-toggle");

    toggle.click();

    expect(byId("selector-list").classList.contains("is-expanded")).toBe(true);
  });

  it("starts with PDF and says what it's for", async () => {
    await openPopup();
    await openExportScreen();

    expect(
      document.querySelector<HTMLInputElement>('input[name="format"]:checked')
        ?.value,
    ).toBe("pdf");
    expect(byId("selector-export-label").textContent).toBe("Download PDF");
    expect(byId("format-hint-text").textContent).toBe(
      en["popup.formatHint.pdf"],
    );
  });

  it("downloads a PDF of the selected messages", async () => {
    await openPopup();
    await openExportScreen();

    rowCheckbox(2).click();
    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const [chosen] = buildPdfBlob.mock.calls[0] as unknown as [
      { id: string }[],
    ];
    const download = sentMessages("DOWNLOAD_START")[0];

    expect(chosen.map((message) => message.id)).toEqual(["1", "2"]);
    expect(download.mimeType).toBe("application/pdf");
    expect(download.filename).toMatch(
      /^chatgpt-export-trip-ideas-\d{4}-\d{2}-\d{2}\.pdf$/,
    );
    expect(download.tabId).toBe(7);

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe(
        en["popup.toast.downloadStarted"],
      );
    });
    expect(byId("selector-export").classList.contains("is-busy")).toBe(false);
    expect(byId("selector-export-label").textContent).toBe("Download PDF");
  });

  it("downloads the chosen file type and remembers it", async () => {
    await openPopup();
    await openExportScreen();

    document
      .querySelector<HTMLInputElement>('input[name="format"][value="md"]')!
      .click();

    expect(byId("selector-export-label").textContent).toBe(
      "Download Markdown",
    );
    expect(byId("format-hint-text").textContent).toBe(
      en["popup.formatHint.md"],
    );
    expect(localStore.popupExportFormat).toBe("md");

    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const download = sentMessages("DOWNLOAD_START")[0];

    expect(download.mimeType).toBe("text/markdown");
    expect(download.filename).toMatch(/\.md$/);
    expect(decodeBase64(download.content as string)).toContain(
      "## User\n\nWhere should I go in **April**?",
    );
    expect(buildPdfBlob).not.toHaveBeenCalled();
  });

  async function downloadAs(format: string): Promise<string> {
    await openPopup();
    await openExportScreen();

    document
      .querySelector<HTMLInputElement>(`input[name="format"][value="${format}"]`)!
      .click();
    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    return decodeBase64(sentMessages("DOWNLOAD_START")[0].content as string);
  }

  it("downloads a Word document", async () => {
    await openPopup();
    await openExportScreen();

    document
      .querySelector<HTMLInputElement>('input[name="format"][value="docx"]')!
      .click();

    expect(byId("selector-export-label").textContent).toBe(
      en["popup.download.docx"],
    );

    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const download = sentMessages("DOWNLOAD_START")[0];

    expect(download.filename).toMatch(/^chatgpt-export-trip-ideas-.*\.docx$/);
    expect(download.mimeType).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    // A ZIP, starting with Word's content types part
    expect(decodeBase64(download.content as string)).toMatch(
      /^PK[\s\S]*\[Content_Types\]\.xml/,
    );
    expect(buildPdfBlob).not.toHaveBeenCalled();
  });

  it("downloads a web page", async () => {
    const html = await downloadAs("html");

    expect(sentMessages("DOWNLOAD_START")[0].filename).toMatch(/\.html$/);
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).toContain("<title>Trip ideas</title>");
    expect(html).toContain(
      '<a href="https://example.com/sakura">cherry blossoms</a>',
    );
  });

  it("starts Markdown files with note properties", async () => {
    const markdown = await downloadAs("md");

    expect(markdown.startsWith(
      [
        "---",
        'title: "Trip ideas"',
        `source: "https://chatgpt.com/c/${UUID}"`,
        "site: ChatGPT",
        "messages: 3",
        "tags:",
        "  - ai-chat",
        "  - chatgpt",
        "---",
        "",
        "## User",
      ].join("\n"),
    )).toBe(true);
  });

  it("moves the export time into the note properties", async () => {
    syncStore = { includeTimestamp: true };

    const markdown = await downloadAs("md");

    expect(markdown).toMatch(/\nexported: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}\n/);
    expect(markdown).not.toContain("_Exported");
  });

  it("leaves note properties out when they're turned off", async () => {
    syncStore = { markdownProperties: false, includeTimestamp: true };

    const markdown = await downloadAs("md");

    expect(markdown.startsWith("_Exported ")).toBe(true);
    expect(markdown).not.toContain("tags:");
  });

  it("leaves note properties out of text files", async () => {
    const text = await downloadAs("txt");

    expect(text).not.toContain("tags:");
    expect(text).not.toContain("---");
  });

  it("writes ChatGPT's math the way Markdown apps show it", async () => {
    conversation = {
      success: true,
      data: {
        messages: [
          { ...MESSAGES[0], content: "What is \\(x\\)?" },
          {
            ...MESSAGES[1],
            content: "It is \\(x = \\frac{1}{2}\\), so\n\\[\nx^2 = \\tfrac14\n\\]",
          },
        ],
        images: [],
      },
    };

    const markdown = await downloadAs("md");

    // Only replies are rewritten; the question stays as typed.
    expect(markdown).toContain("## User\n\nWhat is \\(x\\)?");
    expect(markdown).toContain(
      "It is $x = \\frac{1}{2}$, so\n$$\nx^2 = \\tfrac14\n$$",
    );
  });

  it("starts with the file type picked last time", async () => {
    localStore.popupExportFormat = "csv";

    await openPopup();
    await openExportScreen();

    expect(
      document.querySelector<HTMLInputElement>('input[name="format"]:checked')
        ?.value,
    ).toBe("csv");
    expect(byId("selector-export-label").textContent).toBe("Download CSV");
  });

  it("says when the images come in a ZIP file", async () => {
    conversation = {
      success: true,
      data: {
        messages: [
          { ...MESSAGES[0] },
          {
            ...MESSAGES[1],
            content: "Here:\n\n![Map](images/image-1.png)",
            imagePaths: ["images/image-1.png"],
          },
        ],
        images: [
          {
            path: "images/image-1.png",
            mimeType: "image/png",
            base64: "iVBORw0KGgo=",
            sizeBytes: 8,
          },
        ],
      },
    };
    localStore.popupExportFormat = "txt";

    await openPopup();
    await openExportScreen();

    expect(rows()[1].querySelector(".message-text")!.textContent).toBe(
      "ChatGPTHere:\n\n[Image]",
    );
    expect(byId("format-hint-text").textContent).toBe(
      `${en["popup.formatHint.txt"]} ${en["popup.formatHint.zip"]}`,
    );

    rowCheckbox(1).click();

    expect(byId("format-hint-text").textContent).toBe(
      en["popup.formatHint.txt"],
    );
  });

  it("goes back to the main screen", async () => {
    await openPopup();
    await openExportScreen();

    byId<HTMLButtonElement>("selector-cancel").click();

    expect(byId("main-view").hidden).toBe(false);
    expect(byId("export-view").hidden).toBe(true);
    expect(document.body.classList.contains("is-full")).toBe(false);

    await openExportScreen();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

    expect(byId("main-view").hidden).toBe(false);
  });
});

describe("popup: copy", () => {
  it("copies the whole conversation, as text and formatted, and says how to paste it", async () => {
    await openPopup();

    byId<HTMLButtonElement>("copy").click();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe(
        "Copied! Paste it anywhere with Ctrl+V.",
      );
    });

    const [copy] = sentMessages("COPY_TO_CLIPBOARD");

    expect(copy.data).toContain("## User\n\nWhere should I go in **April**?");
    expect(copy.data).toContain("## User\n\nThanks!");
    // Note properties are for files, not for pasting.
    expect(copy.data).not.toContain("tags:");
    // Word, Google Docs and mail paste the formatted version.
    expect(copy.html).toContain("<h2>User</h2>");
    expect(copy.html).toContain("<strong>April</strong>");
  });

  it("names the keyboard shortcut that copies without the popup", async () => {
    await openPopup();

    await vi.waitFor(() =>
      expect(byId("copy").title).toBe("Shortcut: Alt+Shift+M"),
    );
  });
});

describe("popup: Google Docs, continue in another AI, cite", () => {
  it("copies the chat formatted and opens a new Google Doc to paste it into", async () => {
    await openPopup();
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      byId<HTMLButtonElement>("to-google-docs").click();

      await vi.waitFor(() => {
        expect(byId("toast-text").textContent).toBe(
          "Copied! A new Google Doc opens - paste it with Ctrl+V.",
        );
      });
      expect(sentMessages("COPY_TO_CLIPBOARD")[0].html).toContain("<strong>April</strong>");

      await vi.advanceTimersByTimeAsync(1500);
      expect(tabsCreate).toHaveBeenCalledWith({ url: "https://docs.new/" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("copies the chat as one prompt for the assistant chosen, and opens it", async () => {
    await openPopup();
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      byId<HTMLButtonElement>("continue-chat").click();
      expect(byId("continue-panel").hidden).toBe(false);

      const claude = Array.from(byId("continue-targets").querySelectorAll("button")).find(
        (button) => button.textContent === "Claude",
      );

      claude?.click();

      await vi.waitFor(() => {
        expect(byId("toast-text").textContent).toBe(
          "Copied! Claude opens - paste the chat with Ctrl+V.",
        );
      });

      const [prompt] = sentMessages("COPY_TO_CLIPBOARD");

      expect(prompt.data).toMatch(/^Below is a conversation I had with ChatGPT/);
      expect(prompt.data).toContain("User:\nWhere should I go in **April**?");
      expect(prompt.html).toBeUndefined();

      await vi.advanceTimersByTimeAsync(1500);
      expect(tabsCreate).toHaveBeenCalledWith({ url: "https://claude.ai/new" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows APA, MLA and Chicago citations and copies one", async () => {
    await openPopup();

    byId<HTMLButtonElement>("cite-chat").click();

    await vi.waitFor(() => {
      expect(byId("cite-apa").textContent).toMatch(/^OpenAI\. \(\d{4}\)\. ChatGPT/);
    });
    expect(byId("cite-mla").textContent).toContain('"Where should I go in April?" prompt. ChatGPT');

    byId("cite-panel").querySelector<HTMLButtonElement>('[data-style="chicago"]')?.click();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe("Citation copied.");
    });
    expect(sentMessages("COPY_TO_CLIPBOARD")[0].data).toMatch(/^Text generated by ChatGPT/);
  });
});

describe("popup: save to Notion", () => {
  it("asks to connect Notion first", async () => {
    notionStatus = { success: true, data: { connected: false } };

    await openPopup();
    await openNotionScreen();

    expect(byId("notion-state-title").textContent).toBe(
      en["popup.notion.notConnectedTitle"],
    );
    expect(byId("notion-footer").hidden).toBe(true);

    byId<HTMLButtonElement>("notion-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: "chrome-extension://test-id/options.html#notion",
    });
  });

  it("explains how to share a page when there are none", async () => {
    notionPages = { success: true, data: [] };

    await openPopup();
    await openNotionScreen();

    expect(byId("notion-state-title").textContent).toBe(
      en["popup.notion.noPagesTitle"],
    );
    expect(byId("notion-state-text").textContent).toBe(
      en["popup.notion.noPages"],
    );
  });

  it("saves the chat as a page inside the chosen one", async () => {
    localStore.popupNotionPage = "page-notes";

    await openPopup();
    await openNotionScreen();

    const select = byId<HTMLSelectElement>("notion-page-select");

    expect(select.value).toBe("page-notes");
    expect(select.selectedOptions[0].textContent).toBe("N Notes");
    expect(byId("notion-page-name").textContent).toBe("Trip ideas");

    byId<HTMLButtonElement>("notion-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("notion-state-title").textContent).toBe(
        en["popup.notion.savedTitle"],
      );
    });

    const [save] = sentMessages("NOTION_SAVE_PAGE");
    const blocks = save.blocks as { type: string }[];

    expect(save.parentId).toBe("page-notes");
    expect(save.title).toBe("Trip ideas");
    expect(blocks.map((block) => block.type)).toContain("heading_3");
    expect(byId("notion-state-text").textContent).toBe(
      "The chat is now a page inside Notes.",
    );
    expect(localStore.popupNotionPage).toBe("page-notes");

    byId<HTMLButtonElement>("notion-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: "https://www.notion.so/Trip-ideas-0b2f7a52",
    });
  });

  it("goes back to picking messages", async () => {
    await openPopup();
    await openNotionScreen();

    byId<HTMLButtonElement>("notion-panel-cancel").click();

    expect(byId("export-view").hidden).toBe(false);
    expect(byId("notion-view").hidden).toBe(true);
  });
});

describe("popup: save to Google Drive", () => {
  const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  let drive: ReturnType<typeof fakeDrive>;

  beforeEach(() => {
    drive = fakeDrive();
    localStore.googleDrive = {
      token: "tok1",
      expiresAt: Date.now() + 60 * 60 * 1000,
      account: "me@example.com",
    };
  });

  async function openDriveScreen(): Promise<void> {
    vi.stubGlobal("fetch", drive.fetch);
    await openExportScreen();
    byId<HTMLButtonElement>("selector-drive-button").click();

    await vi.waitFor(() => {
      expect(byId("drive-view").hidden).toBe(false);
      expect(byId("drive-form").hidden && byId("drive-state").hidden).toBe(false);
    });
  }

  function base64(bytes: Uint8Array): string {
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  }

  it("asks to connect Google Drive first", async () => {
    delete localStore.googleDrive;

    await openPopup();
    await openDriveScreen();

    expect(byId("drive-state-title").textContent).toBe(en["popup.drive.notConnectedTitle"]);
    expect(byId("drive-footer").hidden).toBe(true);

    byId<HTMLButtonElement>("drive-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: "chrome-extension://test-id/options.html#google-drive",
    });
  });

  it("saves the chat as a Google Doc made from the Word export, in AI Exporter/<site>", async () => {
    await openPopup();
    await openDriveScreen();

    expect(byId("drive-folder-name").textContent).toBe("AI Exporter / ChatGPT");
    expect(byId("drive-file-label").textContent).toBe("Keep as PDF");

    byId<HTMLButtonElement>("drive-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("drive-state-title").textContent).toBe(en["popup.drive.savedTitle"]);
    });

    const [doc] = drive.documents();

    expect(doc).toMatchObject({
      mimeType: "application/vnd.google-apps.document",
      uploadedAs: DOCX,
      parents: [drive.folders()[1].id],
    });
    expect(doc.name).toMatch(/^chatgpt-export-trip-ideas-/);
    expect(doc.name).not.toMatch(/\.docx$/);
    expect(byId("drive-state-text").textContent).toBe("It's in AI Exporter / ChatGPT in your Drive.");
    expect(localStore.popupDriveMode).toBe("doc");

    byId<HTMLButtonElement>("drive-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: `https://docs.google.com/document/d/${doc.id}/edit?usp=drivesdk`,
    });
  });

  it("updates the same Doc when the chat is saved again", async () => {
    await openPopup();

    for (const title of [en["popup.drive.savedTitle"], en["popup.drive.updatedTitle"]]) {
      await openDriveScreen();
      byId<HTMLButtonElement>("drive-panel-save").click();

      await vi.waitFor(() => {
        expect(byId("drive-state-title").textContent).toBe(title);
      });
      byId<HTMLButtonElement>("drive-state-secondary").click();
    }

    expect(drive.documents()).toHaveLength(1);
    expect(drive.documents()[0].appProperties).toEqual({
      aiExporterDoc: `chatgpt.com/c/${UUID}`,
    });
    expect(byId("drive-state-text").textContent).toBe(
      "The same Google Doc now has the chat as it is now. It's in AI Exporter / ChatGPT in your Drive.",
    );
  });

  it("puts uploaded files in a folder beside the Doc, and links to them there", async () => {
    conversation = {
      success: true,
      data: {
        messages: [
          {
            ...MESSAGES[0],
            content: "[Attachment: notes.txt](attachments/notes.txt)\n\nSum it up.",
            attachmentPaths: ["attachments/notes.txt"],
          },
          { ...MESSAGES[1] },
        ],
        images: [
          {
            path: "attachments/notes.txt",
            mimeType: "text/plain",
            base64: btoa("my notes"),
            sizeBytes: 8,
          },
        ],
      },
    };

    await openPopup();
    await openDriveScreen();
    byId<HTMLButtonElement>("drive-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("drive-state-title").textContent).toBe(en["popup.drive.savedTitle"]);
    });

    const notes = drive.documents().find((file) => file.name === "notes.txt")!;
    const doc = drive.documents().find((file) => file.uploadedAs === DOCX)!;
    const filesFolder = drive.folders().find((folder) => folder.id === notes.parents[0])!;
    const documentXml = (await unzipText(base64(doc.bytes))).get("word/_rels/document.xml.rels");

    expect(notes).toMatchObject({ mimeType: "text/plain", content: "my notes" });

    // Saved again: the same Doc and the same file, nothing new
    byId<HTMLButtonElement>("drive-state-secondary").click();
    await openDriveScreen();
    byId<HTMLButtonElement>("drive-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("drive-state-title").textContent).toBe(en["popup.drive.updatedTitle"]);
    });
    expect(drive.documents()).toHaveLength(2);
    expect(filesFolder.name).toBe(`${doc.name} (files)`);
    expect(documentXml).toContain(`https://docs.google.com/document/d/${notes.id}/edit?usp=drivesdk`);
    expect(documentXml).not.toContain("attachments/notes.txt");
  });

  it("keeps the chosen file type as it is", async () => {
    await openPopup();
    vi.stubGlobal("fetch", drive.fetch);
    await openExportScreen();
    document
      .querySelector<HTMLInputElement>('input[name="format"][value="md"]')!
      .click();
    byId<HTMLButtonElement>("selector-drive-button").click();
    await vi.waitFor(() => expect(byId("drive-form").hidden).toBe(false));

    expect(byId("drive-file-label").textContent).toBe("Keep as Markdown");

    document.querySelector<HTMLInputElement>('input[name="drive-mode"][value="file"]')!.click();
    expect(byId("drive-mode-hint").textContent).toBe(en["popup.drive.fileHint"]);

    byId<HTMLButtonElement>("drive-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("drive-state-title").textContent).toBe(en["popup.drive.savedTitle"]);
    });

    const [file] = drive.documents();

    expect(file.name).toMatch(/\.md$/);
    expect(file.mimeType).toMatch(/^text\/markdown/);
    expect(file.content).toContain("Where should I go in **April**?");
    expect(localStore.popupDriveMode).toBe("file");
    // Saved to Drive instead: nothing downloaded
    expect(sentMessages("DOWNLOAD_START")).toHaveLength(0);
  });

  it("asks to sign in again when Google wants the person, and signs in from the background", async () => {
    localStore.googleDrive = { token: "old", expiresAt: 0, account: "me@example.com" };

    await openPopup();
    (await import("../src/cloud-destinations")).GOOGLE_OAUTH.clientId = "client-1";
    (globalThis as unknown as { chrome: Record<string, unknown> }).chrome.identity = {
      getRedirectURL: () => "https://abcdefghijklmnop.chromiumapp.org/",
      launchWebAuthFlow: vi.fn(async () => {
        throw new Error("User interaction required.");
      }),
    };
    await openDriveScreen();
    byId<HTMLButtonElement>("drive-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("drive-state-title").textContent).toBe(en["drive.error.signIn"]);
    });
    expect(drive.documents()).toHaveLength(0);

    byId<HTMLButtonElement>("drive-state-action").click();

    await vi.waitFor(() => {
      expect(sentMessages("GOOGLE_DRIVE_SIGN_IN")).toHaveLength(1);
    });
    // Signed in (the stub answers success): back to the form
    await vi.waitFor(() => expect(byId("drive-form").hidden).toBe(false));
  });
});

describe("popup: back up this chat", () => {
  it("is offered only while the backup keeps the chats chosen", async () => {
    await openPopup();

    expect(byId("backup-chat").hidden).toBe(true);

    localStore.autoBackup = { enabled: true, chats: "all" };
    await openPopup();

    expect(byId("backup-chat").hidden).toBe(true);
  });

  it("picks the open chat, backs it up straight away, and drops it again", async () => {
    localStore.autoBackup = { enabled: true, every: "day", target: "google-drive", chats: "chosen" };

    await openPopup();
    await vi.waitFor(() => expect(byId("backup-chat").hidden).toBe(false));

    const button = byId<HTMLButtonElement>("backup-chat");

    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(byId("backup-chat-label").textContent).toBe(en["popup.backupChat.off"]);

    button.click();

    await vi.waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("true"));
    expect(localStore.autoBackupChosen).toEqual({ [`chatgpt.com/c/${UUID}`]: "Trip ideas" });
    expect(byId("backup-chat-label").textContent).toBe(en["popup.backupChat.on"]);
    expect(sentMessages("BACKUP_RUN")).toHaveLength(1);

    button.click();

    await vi.waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("false"));
    expect(localStore.autoBackupChosen).toEqual({});
    expect(sentMessages("BACKUP_RUN")).toHaveLength(1);
  });
});

describe("popup: save to GitHub", () => {
  it("asks to connect GitHub first", async () => {
    githubStatus = { success: true, data: { connected: false } };

    await openPopup();
    await openGithubScreen();

    expect(byId("github-state-title").textContent).toBe(
      en["popup.github.notConnectedTitle"],
    );
    expect(byId("github-form").hidden).toBe(true);
    expect(byId("github-footer").hidden).toBe(true);

    byId<HTMLButtonElement>("github-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: "chrome-extension://test-id/options.html#github",
    });
  });

  it("offers to create a repository when there are none", async () => {
    githubRepos = { success: true, data: [] };

    await openPopup();
    await openGithubScreen();

    expect(byId("github-state-title").textContent).toBe(
      en["popup.github.noReposTitle"],
    );

    byId<HTMLButtonElement>("github-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({ url: "https://github.com/new" });
  });

  it("tries again after the repos fail to load", async () => {
    githubRepos = { success: false, error: "Failed to list GitHub repos: 500" };

    await openPopup();
    await openGithubScreen();

    expect(byId("github-state").dataset.tone).toBe("error");
    expect(byId("github-state-text").textContent).toBe(
      "Failed to list GitHub repos: 500",
    );

    githubRepos = {
      success: true,
      data: [{ full_name: "me/notes", private: true }],
    };
    byId<HTMLButtonElement>("github-state-action").click();

    await vi.waitFor(() => {
      expect(byId("github-form").hidden).toBe(false);
    });
  });

  it("saves into a private repo right away and links to the file", async () => {
    localStore.popupGithubRepo = "me/notes";

    await openPopup();
    await openGithubScreen();

    expect(byId<HTMLSelectElement>("github-repo-select").value).toBe(
      "me/notes",
    );
    expect(byId("github-visibility").dataset.visibility).toBe("private");
    expect(byId("github-file-name").textContent).toMatch(
      /^exports\/chatgpt-export-trip-ideas-\d{4}-\d{2}-\d{2}\.md$/,
    );

    byId<HTMLButtonElement>("github-panel-save").click();

    await vi.waitFor(() => {
      expect(byId("github-state-title").textContent).toBe(
        en["popup.github.savedTitle"],
      );
    });

    const [save] = sentMessages("GITHUB_SAVE_FILE");

    expect(save.fullName).toBe("me/notes");
    expect(save.binary).toBe(false);
    expect(save.content).toMatch(/^---\ntitle: "Trip ideas"\n/);
    expect(byId<HTMLDialogElement>("github-confirm").open).toBe(false);
    expect(localStore.popupGithubRepo).toBe("me/notes");
    expect(tabsSendMessage).toHaveBeenCalledWith(7, {
      type: "SHOW_EXPORT_SUCCESS",
    });

    byId<HTMLButtonElement>("github-state-action").click();

    expect(tabsCreate).toHaveBeenCalledWith({
      url: `https://github.com/me/notes/blob/main/exports/${save.filename}`,
    });

    byId<HTMLButtonElement>("github-state-secondary").click();

    expect(byId("main-view").hidden).toBe(false);
  });

  it("asks before saving into a public repo", async () => {
    await openPopup();
    await openGithubScreen();

    expect(byId<HTMLSelectElement>("github-repo-select").value).toBe("me/blog");
    expect(byId("github-visibility").dataset.visibility).toBe("public");

    const confirm = byId<HTMLDialogElement>("github-confirm");

    byId<HTMLButtonElement>("github-panel-save").click();

    expect(confirm.open).toBe(true);

    byId<HTMLButtonElement>("github-confirm-cancel").click();

    expect(confirm.open).toBe(false);
    expect(sentMessages("GITHUB_SAVE_FILE")).toHaveLength(0);

    byId<HTMLButtonElement>("github-panel-save").click();
    byId<HTMLButtonElement>("github-confirm-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("GITHUB_SAVE_FILE")).toHaveLength(1);
    });
    expect(sentMessages("GITHUB_SAVE_FILE")[0].fullName).toBe("me/blog");
  });

  it("goes back to picking messages", async () => {
    await openPopup();
    await openGithubScreen();

    byId<HTMLButtonElement>("github-panel-cancel").click();

    expect(byId("export-view").hidden).toBe(false);
    expect(byId("github-view").hidden).toBe(true);
  });
});

/* The files in a ZIP, by path, as text */
async function unzipText(base64: string): Promise<Map<string, string>> {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const files = new Map<string, string>();
  let offset = 0;

  while (view.getUint32(offset, true) === 0x04034b50) {
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;

    files.set(
      new TextDecoder().decode(bytes.subarray(nameStart, nameStart + nameLength)),
      new TextDecoder().decode(bytes.subarray(dataStart, dataStart + size)),
    );
    offset = dataStart + size;
  }

  return files;
}

describe("popup: collection", () => {
  const CLAUDE_TAB = {
    id: 8,
    url: `https://claude.ai/chat/${UUID}`,
    title: "Rome - Claude",
  };

  function collectionRows(): HTMLLIElement[] {
    return Array.from(document.querySelectorAll<HTMLLIElement>(".collection-item"));
  }

  function rowTitles(): string[] {
    return collectionRows().map(
      (row) => row.querySelector(".collection-item-title")!.textContent ?? "",
    );
  }

  /* The ↑, ↓ and ✕ buttons of a row */
  function rowButton(index: number, label: string): HTMLButtonElement {
    return collectionRows()[index].querySelector<HTMLButtonElement>(
      `button[aria-label="${label}"]`,
    )!;
  }

  async function addChat(tab: typeof CHATGPT_TAB, uncheck: number[] = []): Promise<void> {
    activeTab = { ...tab };
    await openPopup();
    await openExportScreen();

    for (const index of uncheck) {
      rowCheckbox(index).click();
    }

    const before = byId("toast-text").textContent;

    byId<HTMLButtonElement>("selector-collection-button").click();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).not.toBe(before);
      expect(byId("toast-text").textContent).toMatch(/^Added to the collection/);
    });
  }

  async function openCollection(): Promise<void> {
    byId<HTMLButtonElement>("collection-back").click();
    byId<HTMLButtonElement>("selector-cancel").click();
    byId<HTMLButtonElement>("open-collection").click();

    await vi.waitFor(() => {
      expect(byId("collection-view").hidden).toBe(false);
    });
  }

  it("adds the selected messages and counts the chats", async () => {
    await openPopup();
    expect(byId("open-collection-label").textContent).toBe(en["popup.collection.title"]);

    await addChat(CHATGPT_TAB, [2]);
    expect(byId("toast-text").textContent).toBe("Added to the collection. Chats in it: 1");
    expect(byId("open-collection-label").textContent).toBe("Collection (1)");

    await addChat(CLAUDE_TAB);
    expect(byId("open-collection-label").textContent).toBe("Collection (2)");

    await openCollection();

    expect(rowTitles()).toEqual(["ChatGPT: Trip ideas", "Claude: Rome"]);
    expect(
      collectionRows()[0].querySelector(".collection-item-meta")!.textContent,
    ).toMatch(/^Messages: 2 · added /);
    expect(byId("collection-empty").hidden).toBe(true);
    expect(rowButton(0, "Move up").disabled).toBe(true);
    expect(rowButton(1, "Move down").disabled).toBe(true);
  });

  it("can't add when no message is selected", async () => {
    await openPopup();
    await openExportScreen();

    byId<HTMLInputElement>("selector-select-all").click();
    if (rowCheckbox(0).checked) {
      byId<HTMLInputElement>("selector-select-all").click();
    }

    expect(byId<HTMLButtonElement>("selector-collection-button").disabled).toBe(true);
  });

  it("reorders, removes, and clears only on the second click", async () => {
    await addChat(CHATGPT_TAB);
    await addChat(CLAUDE_TAB);
    await openCollection();

    rowButton(0, "Move down").click();
    await vi.waitFor(() => {
      expect(rowTitles()).toEqual(["Claude: Rome", "ChatGPT: Trip ideas"]);
    });

    rowButton(0, "Remove").click();
    await vi.waitFor(() => {
      expect(rowTitles()).toEqual(["ChatGPT: Trip ideas"]);
    });

    const clear = byId<HTMLButtonElement>("collection-clear");

    clear.click();
    expect(clear.textContent).toBe(en["popup.collection.clearConfirm"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(rowTitles()).toHaveLength(1);

    clear.click();
    await vi.waitFor(() => {
      expect(rowTitles()).toEqual([]);
      expect(byId("collection-empty").hidden).toBe(false);
      expect(byId<HTMLButtonElement>("collection-export").disabled).toBe(true);
    });
  });

  it("saves every chat as one PDF, each message knowing its chat", async () => {
    await addChat(CHATGPT_TAB, [2]);
    await addChat(CLAUDE_TAB);
    await openCollection();

    byId<HTMLButtonElement>("collection-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const [messages, , , title, url] = buildPdfBlob.mock.calls.at(-1) as unknown as [
      { id: string; chat?: { title: string; url?: string } }[],
      unknown,
      unknown,
      string,
      string | undefined,
    ];
    const download = sentMessages("DOWNLOAD_START")[0];

    expect(messages.map((message) => message.id)).toEqual(["1-1", "1-2", "2-1", "2-2", "2-3"]);
    expect(messages[0].chat).toMatchObject({ title: "Trip ideas - ChatGPT", url: CHATGPT_TAB.url });
    expect(messages[4].chat).toMatchObject({ title: "Rome - Claude", url: CLAUDE_TAB.url });
    expect(title).toBe("AI chats collection");
    expect(url).toBeUndefined();
    expect(download.filename).toMatch(/\.pdf$/);
    expect(download.tabId).toBeUndefined();
  });

  it("saves it as Markdown, with its contents first", async () => {
    await addChat(CHATGPT_TAB);
    await addChat(CLAUDE_TAB);
    await openCollection();

    document
      .querySelector<HTMLInputElement>('input[name="collection-format"][value="md"]')!
      .click();
    byId<HTMLButtonElement>("collection-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const download = sentMessages("DOWNLOAD_START")[0];
    const markdown = decodeBase64(download.content as string);

    expect(download.filename).toMatch(/\.md$/);
    expect(markdown).toContain("## Contents\n\n1. ChatGPT: Trip ideas\n2. Claude: Rome");
    expect(markdown).toContain("# 2. Claude: Rome");
    expect(markdown).toContain("## Claude");
  });
});

describe("popup: uploaded files", () => {
  beforeEach(() => {
    conversation = {
      success: true,
      data: {
        messages: [
          {
            ...MESSAGES[0],
            content: "[Attachment: notes.txt](attachments/notes.txt)\n\nSum it up.",
            attachmentPaths: ["attachments/notes.txt"],
          },
          { ...MESSAGES[1] },
        ],
        images: [
          {
            path: "attachments/notes.txt",
            mimeType: "text/plain",
            base64: btoa("my notes"),
            sizeBytes: 8,
          },
        ],
      },
    };
  });

  it("saves a PDF with them as a ZIP of the PDF and an attachments/ folder", async () => {
    await openPopup();
    await openExportScreen();

    expect(byId("format-hint-text").textContent).toBe(
      `${en["popup.formatHint.pdf"]} ${en["popup.formatHint.zipFiles"]}`,
    );

    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    const download = sentMessages("DOWNLOAD_START")[0];
    const files = await unzipText(download.content as string);
    const folder = (download.filename as string).replace(/\.zip$/, "");

    expect(download.filename).toMatch(/\.zip$/);
    expect(files.get(`${folder}/${folder}.pdf`)).toBe("%PDF-1.7");
    expect(files.get(`${folder}/attachments/notes.txt`)).toBe("my notes");
  });

  it("leaves them out when their message isn't selected", async () => {
    await openPopup();
    await openExportScreen();

    rowCheckbox(0).click();
    expect(byId("format-hint-text").textContent).toBe(en["popup.formatHint.pdf"]);

    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(sentMessages("DOWNLOAD_START")).toHaveLength(1);
    });

    expect(sentMessages("DOWNLOAD_START")[0].filename).toMatch(/\.pdf$/);
  });
});

describe("popup: cloud copy", () => {
  it("says why the copy to the cloud failed, though the download started", async () => {
    downloadReply = {
      success: true,
      data: { downloadId: 1, cloudErrors: ["Drime Cloud didn't accept the token."] },
    };

    await openPopup();
    await openExportScreen();
    byId<HTMLButtonElement>("selector-export").click();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe("Drime Cloud didn't accept the token.");
    });
    expect(byId("toast").dataset.tone).toBe("error");
  });
});

describe("popup: Gemini pictures", () => {
  const GEMINI_TAB = {
    id: 9,
    url: "https://gemini.google.com/app/e87b6c6ac16404a5",
    title: "Trip ideas - Google Gemini",
  };

  beforeEach(() => {
    activeTab = { ...GEMINI_TAB };
    syncStore = { downloadImagesLocally: true };
    conversation = {
      success: true,
      data: {
        messages: [
          { ...MESSAGES[0], content: "[Image attachment could not be downloaded]\n\nWhat is this?" },
          { ...MESSAGES[1] },
        ],
        images: [],
      },
    };
  });

  it("says where to allow Google's image server when a picture failed", async () => {
    await openPopup();
    await openExportScreen();

    await vi.waitFor(() => {
      expect(byId("toast-text").textContent).toBe(
        en["popup.geminiImagesHint"].replace("{{setting}}", en["options.images.title"]),
      );
    });
  });

  it("says nothing once it's allowed", async () => {
    googleImagesAllowed = true;

    await openPopup();
    await openExportScreen();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(byId("toast-text").textContent).not.toBe(
      en["popup.geminiImagesHint"].replace("{{setting}}", en["options.images.title"]),
    );
  });
});
