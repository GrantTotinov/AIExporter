// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import OPTIONS_HTML from "../public/options.html?raw";
import en from "../src/locales/en.json";
import { fakeDrive, googleSignIn } from "./fake-drive";
import de from "../src/locales/de.json";
import { RELEASE_NOTES } from "../src/release-notes";
import {
  DEFAULT_PDF_SETTINGS,
  DEFAULT_SETTINGS,
  type Settings,
} from "../src/settings";

const OPTIONS_BODY = OPTIONS_HTML.slice(
  OPTIONS_HTML.indexOf("<body>") + "<body>".length,
  OPTIONS_HTML.indexOf("</body>"),
);

let stored: Record<string, unknown> = {};

const storageGet = vi.fn(async (defaults: Record<string, unknown>) => ({
  ...defaults,
  ...structuredClone(stored),
}));

const storageSet = vi.fn(async (items: Record<string, unknown>) => {
  Object.assign(stored, structuredClone(items));
});

/* chrome.storage.local: the automatic backup's settings and status */
let localStored: Record<string, unknown> = {};

const localGet = vi.fn(async (keys: string[]) =>
  Object.fromEntries(
    keys.filter((key) => key in localStored).map((key) => [key, localStored[key]]),
  ),
);

const localSet = vi.fn(async (items: Record<string, unknown>) => {
  Object.assign(localStored, structuredClone(items));
});

const localRemove = vi.fn(async (keys: string | string[]) => {
  for (const key of [keys].flat()) {
    delete localStored[key];
  }
});

let githubStatus: { connected: boolean; login?: string } = { connected: false };
let githubRepos: { full_name: string; private: boolean }[] = [];
/* What the person answers when the browser asks to allow GitHub */
let allowGithub = true;

/* The keys the browser gave the manifest's commands */
let commandShortcuts: { name: string; shortcut: string }[] = [];

const sendMessage = vi.fn(async (message: { type: string }) => {
  if (message.type === "GITHUB_GET_STATUS") {
    return { success: true, data: githubStatus };
  }

  if (message.type === "GITHUB_LIST_REPOS") {
    return { success: true, data: githubRepos };
  }

  if (message.type === "GITHUB_START_AUTH") {
    return {
      success: true,
      data: {
        userCode: "ABCD-1234",
        verificationUri: "https://github.com/login/device",
      },
    };
  }

  return { success: true };
});

const permissionsRequest = vi.fn(async () => allowGithub);
/* The optional hosts the person has allowed so far */
let grantedOrigins: string[] = [];
const permissionsContains = vi.fn(async ({ origins }: { origins: string[] }) =>
  origins.every((origin) => grantedOrigins.includes(origin)),
);
const tabsCreate = vi.fn();

function byId<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function setting(helpKey: string): HTMLElement {
  return document.querySelector(`[data-help="${helpKey}"]`) as HTMLElement;
}

function savedSettings(): Settings {
  const calls = storageSet.mock.calls;

  return calls[calls.length - 1][0] as unknown as Settings;
}

async function loadOptionsPage(initial: Partial<Settings> = {}): Promise<void> {
  stored = structuredClone(initial) as Record<string, unknown>;

  vi.stubGlobal("chrome", {
    storage: {
      sync: { get: storageGet, set: storageSet },
      local: { get: localGet, set: localSet, remove: localRemove },
      onChanged: { addListener: vi.fn() },
    },
    runtime: {
      getManifest: () => ({ version: "2.3.0" }),
      sendMessage,
      onMessage: { addListener: vi.fn() },
    },
    permissions: { request: permissionsRequest, contains: permissionsContains },
    tabs: { create: tabsCreate },
    commands: { getAll: vi.fn(async () => commandShortcuts) },
    i18n: { getUILanguage: () => "en-US" },
  });

  document.body.innerHTML = OPTIONS_BODY;
  delete document.documentElement.dataset.theme;

  vi.resetModules();
  await import("../src/options.ts");

  await vi.waitFor(() => {
    expect(byId<HTMLInputElement>("pdfFontSize").value).not.toBe("");
    expect(sendMessage).toHaveBeenCalled();
  });

  storageSet.mockClear();
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function commit(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

beforeEach(() => {
  vi.clearAllMocks();
  localStored = {};
  githubStatus = { connected: false };
  githubRepos = [];
  allowGithub = true;
  grantedOrigins = [];
  commandShortcuts = [];
  vi.useFakeTimers();
});

/*
 * Each test imports a fresh copy of options.ts. A save still
 * waiting on its timer when a test ends would otherwise fire
 * during a later test and write into that test's storage, so
 * pending timers run here, while this test's stubs are live.
 */
afterEach(async () => {
  await vi.runOnlyPendingTimersAsync();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("options page", () => {
  it("shows the stored settings", async () => {
    await loadOptionsPage({
      includeTimestamp: true,
      headingStyle: "bold",
      theme: "dark",
      pdf: { ...DEFAULT_PDF_SETTINGS, fontSize: 14, orientation: "landscape" },
    });

    expect(byId<HTMLInputElement>("includeTimestamp").checked).toBe(true);
    expect(
      document.querySelector<HTMLInputElement>(
        'input[name="headingStyle"][value="bold"]',
      )?.checked,
    ).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(byId<HTMLInputElement>("pdfFontSize").value).toBe("14");
    expect(
      document.querySelector<HTMLInputElement>(
        'input[name="pdfOrientation"][value="landscape"]',
      )?.checked,
    ).toBe(true);
    expect(document.title).toBe(en["options.title"]);
    expect(byId("app-version").textContent).toBe("Version 2.3.0");
  });

  it("fills in PDF options missing from what's stored", async () => {
    await loadOptionsPage({
      pdf: { fontSize: 12 } as Settings["pdf"],
    });

    expect(byId<HTMLInputElement>("pdfFontSize").value).toBe("12");
    expect(byId<HTMLInputElement>("pdfMarginTop").value).toBe(
      String(DEFAULT_PDF_SETTINGS.marginTop),
    );
    expect(byId<HTMLInputElement>("pdfUserInfoText").value).toBe("");
  });

  describe("auto-save", () => {
    it("saves a switch as soon as it's flipped", async () => {
      await loadOptionsPage();

      byId<HTMLInputElement>("includeTimestamp").click();
      await vi.advanceTimersByTimeAsync(300);

      expect(storageSet).toHaveBeenCalledTimes(1);
      expect(savedSettings().includeTimestamp).toBe(true);
      expect(byId("toast").classList.contains("is-visible")).toBe(true);
      expect(byId("toast-text").textContent).toBe(en["options.saved"]);
    });

    it("turns note properties for Markdown files off and on", async () => {
      await loadOptionsPage();

      const toggle = byId<HTMLInputElement>("markdownProperties");

      expect(toggle.checked).toBe(true);
      expect(byId("markdownProperties-desc").textContent?.trim()).toBe(
        en["options.properties.desc"],
      );

      toggle.click();
      await vi.advanceTimersByTimeAsync(300);

      expect(savedSettings().markdownProperties).toBe(false);
    });

    it("turns message dates and models on, off by default", async () => {
      await loadOptionsPage();

      const toggle = byId<HTMLInputElement>("includeMessageDetails");

      expect(toggle.checked).toBe(false);
      expect(byId("includeMessageDetails-desc").textContent?.trim()).toBe(
        en["options.messageDetails.desc"],
      );

      toggle.click();
      await vi.advanceTimersByTimeAsync(300);

      expect(savedSettings().includeMessageDetails).toBe(true);
    });

    it("merges a burst of clicks into one write", async () => {
      await loadOptionsPage();

      const plus = setting("options.fontSize.help").querySelector<HTMLElement>(
        '.stepper-button[data-step="1"]',
      )!;

      plus.click();
      plus.click();
      plus.click();
      await vi.advanceTimersByTimeAsync(300);

      expect(storageSet).toHaveBeenCalledTimes(1);
      expect(savedSettings().pdf.fontSize).toBe(DEFAULT_PDF_SETTINGS.fontSize + 3);
    });

    it("waits for a pause in typing before saving text", async () => {
      await loadOptionsPage({
        pdf: { ...DEFAULT_PDF_SETTINGS, includeUserInfo: true },
      });

      typeInto(byId("pdfUserInfoText"), "Prepared by Grandma");
      await vi.advanceTimersByTimeAsync(500);

      expect(storageSet).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(400);

      expect(storageSet).toHaveBeenCalledTimes(1);
      expect(savedSettings().pdf.userInfoText).toBe("Prepared by Grandma");
    });

    it("saves right away when the page is closed mid-typing", async () => {
      await loadOptionsPage();

      typeInto(byId("pdfUserInfoText"), "Confidential");
      window.dispatchEvent(new Event("pagehide"));
      await vi.advanceTimersByTimeAsync(0);

      expect(storageSet).toHaveBeenCalledTimes(1);
      expect(savedSettings().pdf.userInfoText).toBe("Confidential");
    });

    it("doesn't write again when nothing changed", async () => {
      await loadOptionsPage();

      byId("includeTimestamp").dispatchEvent(
        new Event("change", { bubbles: true }),
      );
      await vi.advanceTimersByTimeAsync(300);

      expect(storageSet).not.toHaveBeenCalled();
    });

    it("says so when saving fails", async () => {
      await loadOptionsPage();
      storageSet.mockRejectedValueOnce(new Error("QUOTA_BYTES quota exceeded"));

      byId<HTMLInputElement>("askWhereToSave").click();
      await vi.advanceTimersByTimeAsync(300);

      expect(byId("toast").dataset.tone).toBe("error");
      expect(byId("toast-text").textContent).toBe(en["options.saveFailed"]);

      // The next change still gets saved
      byId<HTMLInputElement>("includeTimestamp").click();
      await vi.advanceTimersByTimeAsync(300);

      expect(savedSettings().askWhereToSave).toBe(false);
      expect(savedSettings().includeTimestamp).toBe(true);
    });
  });

  describe("number fields", () => {
    it("keeps a typed number within the field's range", async () => {
      await loadOptionsPage();

      const fontSize = byId<HTMLInputElement>("pdfFontSize");

      commit(fontSize, "99");
      await vi.advanceTimersByTimeAsync(300);

      expect(fontSize.value).toBe("24");
      expect(savedSettings().pdf.fontSize).toBe(24);
    });

    it("goes back to the saved value when a field is cleared", async () => {
      await loadOptionsPage({
        pdf: { ...DEFAULT_PDF_SETTINGS, marginLeft: 25 },
      });

      const marginLeft = byId<HTMLInputElement>("pdfMarginLeft");

      commit(marginLeft, "");

      expect(marginLeft.value).toBe("25");
    });

    it("disables - at the minimum and + at the maximum", async () => {
      await loadOptionsPage();

      const fontSize = byId<HTMLInputElement>("pdfFontSize");
      const [minus, plus] = Array.from(
        setting("options.fontSize.help").querySelectorAll<HTMLButtonElement>(
          ".stepper-button",
        ),
      );

      typeInto(fontSize, "6");
      expect(minus.disabled).toBe(true);
      expect(plus.disabled).toBe(false);

      typeInto(fontSize, "24");
      expect(minus.disabled).toBe(false);
      expect(plus.disabled).toBe(true);
    });

    it("draws the margins preview for the chosen page direction", async () => {
      await loadOptionsPage();

      const preview = byId("page-preview");

      expect(parseFloat(preview.style.height)).toBeGreaterThan(
        parseFloat(preview.style.width),
      );

      document
        .querySelector<HTMLInputElement>(
          'input[name="pdfOrientation"][value="landscape"]',
        )!
        .click();

      expect(parseFloat(preview.style.width)).toBeGreaterThan(
        parseFloat(preview.style.height),
      );
    });
  });

  it("shows the footer text box only while its switch is on", async () => {
    await loadOptionsPage();

    const toggle = byId<HTMLInputElement>("pdfIncludeUserInfo");
    const row = byId("pdfUserInfoTextRow");

    expect(row.hidden).toBe(true);

    toggle.click();
    expect(row.hidden).toBe(false);

    toggle.click();
    expect(row.hidden).toBe(true);
  });

  describe("search", () => {
    function search(query: string): void {
      typeInto(byId("search"), query);
    }

    it("keeps only the settings that match every word", async () => {
      await loadOptionsPage();

      search("page numbers");

      expect(
        setting("options.pageNumbers.help").classList.contains("is-filtered"),
      ).toBe(false);
      expect(
        setting("options.language.help").classList.contains("is-filtered"),
      ).toBe(true);
      expect(byId("general").classList.contains("is-filtered")).toBe(true);
      expect(
        document
          .querySelector('.nav-link[href="#general"]')
          ?.classList.contains("is-dimmed"),
      ).toBe(true);
      expect(byId("search-empty").hidden).toBe(true);
    });

    it("ignores case and accents", async () => {
      await loadOptionsPage();

      search("PÁGE NÚMBERS");

      expect(
        setting("options.pageNumbers.help").classList.contains("is-filtered"),
      ).toBe(false);
    });

    it("keeps a whole section when its name matches", async () => {
      await loadOptionsPage();

      search("saving files");

      expect(
        setting("options.downloadFolder.help").classList.contains(
          "is-filtered",
        ),
      ).toBe(false);
      expect(
        setting("options.askWhereToSave.help").classList.contains(
          "is-filtered",
        ),
      ).toBe(false);
    });

    it("offers a way back when nothing matches", async () => {
      await loadOptionsPage();

      search("zzzz");

      expect(byId("search-empty").hidden).toBe(false);
      expect(byId("search-empty-text").textContent).toContain("zzzz");

      byId("search-clear").click();

      expect(byId<HTMLInputElement>("search").value).toBe("");
      expect(byId("search-empty").hidden).toBe(true);
      expect(document.querySelectorAll(".is-filtered")).toHaveLength(0);
    });
  });

  describe("help tooltips", () => {
    it("opens the help and tip for a setting from its ? button", async () => {
      await loadOptionsPage();

      const button = setting("options.images.help").querySelector<HTMLElement>(
        ".help-button",
      )!;

      button.click();

      expect(byId("tooltip").hidden).toBe(false);
      expect(byId("tooltip-text").textContent).toBe(en["options.images.help"]);
      expect(byId("tooltip-tip-text").textContent).toBe(
        en["options.images.tip"],
      );
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(button.getAttribute("aria-describedby")).toBe("tooltip");

      button.click();

      expect(byId("tooltip").hidden).toBe(true);
      expect(button.getAttribute("aria-expanded")).toBe("false");
    });

    it("closes with Escape", async () => {
      await loadOptionsPage();

      setting("options.margins.help")
        .querySelector<HTMLElement>(".help-button")!
        .click();
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

      expect(byId("tooltip").hidden).toBe(true);
    });

    it("gives every setting a help text and a tip", async () => {
      await loadOptionsPage();

      // Patch notes' rows are versions, not settings
      const settings = Array.from(
        document.querySelectorAll<HTMLElement>(".setting"),
      ).filter((row) => !row.closest("#patch-notes"));

      expect(settings.length).toBeGreaterThan(0);

      for (const row of settings) {
        expect(en).toHaveProperty([row.dataset.help!]);
        expect(en).toHaveProperty([row.dataset.tip!]);
        expect(row.querySelector(".help-button")).not.toBeNull();
      }
    });
  });

  describe("patch notes", () => {
    const rows = (): HTMLElement[] =>
      Array.from(byId("patch-notes-list").querySelectorAll<HTMLElement>(".setting"));
    const title = (row: HTMLElement): string => row.querySelector("h3")?.textContent ?? "";
    const row = (version: string): HTMLElement =>
      rows().find((r) => title(r).split(" ")[1] === version)!;

    it("lists every version, newest first, with its day and what was new or fixed", async () => {
      await loadOptionsPage();

      expect(rows().map((r) => title(r).split(" ")[1])).toEqual(Object.keys(RELEASE_NOTES));
      expect(title(row("3.3.1"))).toBe("Version 3.3.1 December 17, 2026");
      expect(title(row("0.1.0"))).toBe("Version 0.1.0 August 29, 2026");
      expect(row("0.1.0").querySelector("time")?.dateTime).toBe("2026-08-29");

      const fix = row("3.3.1").querySelector("li")!;

      expect(fix.querySelector(".patch-kind")?.textContent).toBe("Fixed");
      expect(fix.querySelector(".patch-kind")?.classList.contains("patch-kind--fix")).toBe(true);
      expect(fix.querySelector("strong")?.textContent).toBe(RELEASE_NOTES["3.3.1"].en[0][0]);
      expect(fix.querySelector(".patch-text")?.textContent).toBe(RELEASE_NOTES["3.3.1"].en[0][1]);
      expect(row("3.4.0").querySelector(".patch-kind")?.textContent).toBe("New");
      expect(row("3.2.0").querySelectorAll("li")).toHaveLength(RELEASE_NOTES["3.2.0"].en.length);
      expect(byId("patch-notes").classList.contains("is-filtered")).toBe(false);
      expect(document.querySelector('.nav-link[href="#patch-notes"]')?.textContent?.trim()).toBe("Patch notes");
    });

    it("is in the page's language, and changes with it", async () => {
      await loadOptionsPage();

      const language = byId<HTMLSelectElement>("language");

      language.value = "de";
      language.dispatchEvent(new Event("change", { bubbles: true }));
      await vi.waitFor(() => {
        expect(document.documentElement.lang).toBe("de");
      });

      expect(title(row("3.3.1"))).toBe("Version 3.3.1 17. Dezember 2026");
      expect(row("3.3.1").querySelector(".patch-kind")?.textContent).toBe(de["options.patchNotes.fixed"]);
      expect(row("3.3.1").querySelector("strong")?.textContent).toBe(RELEASE_NOTES["3.3.1"].de[0][0]);
      expect(byId("patch-notes-title").textContent?.trim()).toBe(de["options.patchNotes.title"]);
    });

    it("is searched like the settings", async () => {
      await loadOptionsPage();

      typeInto(byId("search"), "drime");

      expect(
        rows().filter((r) => !r.classList.contains("is-filtered")).map((r) => title(r).split(" ")[1]),
      ).toEqual(["3.2.0"]);
      expect(byId("patch-notes").classList.contains("is-filtered")).toBe(false);

      typeInto(byId("search"), "");

      expect(rows().some((r) => r.classList.contains("is-filtered"))).toBe(false);
    });
  });

  it("switches the page to a new language at once and saves it", async () => {
    await loadOptionsPage();

    const language = byId<HTMLSelectElement>("language");

    language.value = "de";
    language.dispatchEvent(new Event("change", { bubbles: true }));

    await vi.waitFor(() => {
      expect(document.documentElement.lang).toBe("de");
    });

    expect(savedSettings().language).toBe("de");
    expect(document.querySelector("h1")?.textContent).toBe(de["options.title"]);
    expect(byId("toast-text").textContent).toBe(de["options.saved"]);
  });

  describe("restore defaults", () => {
    const customized: Partial<Settings> = {
      language: "de",
      theme: "dark",
      includeTimestamp: true,
      pdf: { ...DEFAULT_PDF_SETTINGS, fontSize: 18 },
    };

    it("asks first and does nothing on Cancel", async () => {
      await loadOptionsPage(customized);

      byId("reset-defaults").click();

      expect(byId("reset-confirm").hidden).toBe(false);
      expect(byId("reset-defaults").hidden).toBe(true);

      byId("reset-cancel").click();

      expect(byId("reset-confirm").hidden).toBe(true);
      expect(byId("reset-defaults").hidden).toBe(false);
      expect(storageSet).not.toHaveBeenCalled();
    });

    it("puts every setting back, language included", async () => {
      await loadOptionsPage(customized);

      expect(document.documentElement.lang).toBe("de");

      byId("reset-defaults").click();
      byId("reset-yes").click();

      await vi.waitFor(() => {
        expect(document.documentElement.lang).toBe("en");
      });

      expect(savedSettings()).toEqual(DEFAULT_SETTINGS);
      expect(document.documentElement.dataset.theme).toBeUndefined();
      expect(byId<HTMLInputElement>("pdfFontSize").value).toBe(
        String(DEFAULT_PDF_SETTINGS.fontSize),
      );
      expect(byId("toast-text").textContent).toBe(en["options.reset.done"]);
    });
  });

  describe("file names", () => {
    function choose(select: HTMLSelectElement, value: string): void {
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const DATE = String.raw`\d{4}-\d{2}-\d{2}`;

    it("offers ready-made patterns, with an example of each", async () => {
      await loadOptionsPage();

      const style = byId<HTMLSelectElement>("fileNameStyle");

      expect(style.value).toBe("standard");
      expect(byId("fileNameCustomRow").hidden).toBe(true);
      expect(byId("fileNameExampleName").textContent).toMatch(
        new RegExp(`^chatgpt-export-trip-ideas-${DATE}\\.pdf$`),
      );

      choose(style, "dateTitle");
      expect(byId("fileNameExampleName").textContent).toMatch(
        new RegExp(`^${DATE} Trip ideas\\.pdf$`),
      );

      await vi.advanceTimersByTimeAsync(300);
      expect(savedSettings().fileNameTemplate).toBe("{date} {title}");

      choose(style, "siteTitleDate");
      expect(byId("fileNameExampleName").textContent).toMatch(
        new RegExp(`^ChatGPT - Trip ideas - ${DATE}\\.pdf$`),
      );
    });

    it("opens a box for the person's own pattern, ready to change", async () => {
      await loadOptionsPage();

      const input = byId<HTMLInputElement>("fileNameTemplate");

      choose(byId<HTMLSelectElement>("fileNameStyle"), "custom");

      expect(byId("fileNameCustomRow").hidden).toBe(false);
      expect(input.value).toBe("{date} {title}");
      expect(document.activeElement).toBe(input);

      typeInto(input, "{title} by me");
      expect(byId("fileNameExampleName").textContent).toBe("Trip ideas by me.pdf");

      await vi.advanceTimersByTimeAsync(900);
      expect(savedSettings().fileNameTemplate).toBe("{title} by me");
    });

    it("types a token in with the buttons", async () => {
      await loadOptionsPage();

      const input = byId<HTMLInputElement>("fileNameTemplate");

      choose(byId<HTMLSelectElement>("fileNameStyle"), "custom");
      typeInto(input, "Notes");
      document
        .querySelector<HTMLButtonElement>('.token-button[data-token="time"]')
        ?.click();

      expect(input.value).toBe("Notes {time}");
      expect(byId("fileNameExampleName").textContent).toMatch(
        /^Notes \d{2}-\d{2}\.pdf$/,
      );

      await vi.advanceTimersByTimeAsync(900);
      expect(savedSettings().fileNameTemplate).toBe("Notes {time}");
    });

    it("shows a stored pattern of the person's own", async () => {
      await loadOptionsPage({ fileNameTemplate: "{title} ({date})" });

      expect(byId<HTMLSelectElement>("fileNameStyle").value).toBe("custom");
      expect(byId("fileNameCustomRow").hidden).toBe(false);
      expect(byId<HTMLInputElement>("fileNameTemplate").value).toBe(
        "{title} ({date})",
      );
    });

    it("shows the example in the page's language", async () => {
      await loadOptionsPage({ language: "de", fileNameTemplate: "{title}" });

      expect(byId("fileNameExampleName").textContent).toBe(
        `${de["options.fileName.sampleTitle"]}.pdf`,
      );
    });
  });

  describe("keyboard shortcuts", () => {
    function shortcutChip(command: string): HTMLElement {
      return document.querySelector(`.shortcut[data-command="${command}"]`) as HTMLElement;
    }

    it("shows the keys the browser gave, and when one has none", async () => {
      commandShortcuts = [
        { name: "_execute_action", shortcut: "Ctrl+Shift+Y" },
        { name: "copy-chat", shortcut: "" },
      ];

      await loadOptionsPage();

      await vi.waitFor(() =>
        expect(shortcutChip("_execute_action").textContent).toBe("Ctrl+Shift+Y"),
      );
      expect(shortcutChip("copy-chat").textContent).toBe(en["options.shortcuts.notSet"]);
      expect(shortcutChip("copy-chat").classList.contains("is-unset")).toBe(true);
    });

    it("keeps the suggested keys when the browser can't say", async () => {
      await loadOptionsPage();

      expect(shortcutChip("copy-chat").textContent).toBe("Alt+Shift+M");
    });

    it("opens the browser's page for changing them", async () => {
      await loadOptionsPage();

      byId<HTMLButtonElement>("open-shortcut-settings").click();

      expect(tabsCreate).toHaveBeenCalledWith({ url: "chrome://extensions/shortcuts" });
    });
  });

  it("shows who GitHub is connected as", async () => {
    githubStatus = { connected: true, login: "octocat" };

    await loadOptionsPage();

    await vi.waitFor(() => {
      expect(byId("github-status").textContent).toBe("Connected as octocat");
    });

    expect(byId("github-connect").hidden).toBe(true);
    expect(byId("github-disconnect").hidden).toBe(false);
  });

  describe("Connect GitHub", () => {
    function sentTypes(): string[] {
      return sendMessage.mock.calls.map(([message]) => message.type);
    }

    it("asks the browser for GitHub in the click itself", async () => {
      await loadOptionsPage();

      byId<HTMLButtonElement>("github-connect").click();

      // Synchronously: Firefox only shows the prompt in a click.
      expect(permissionsRequest).toHaveBeenCalledWith({
        origins: ["https://github.com/*", "https://api.github.com/*"],
      });
    });

    it("stops and says why when GitHub isn't allowed", async () => {
      allowGithub = false;

      await loadOptionsPage();
      sendMessage.mockClear();

      byId<HTMLButtonElement>("github-connect").click();

      await vi.waitFor(() => {
        expect(byId("github-status").textContent).toBe(
          en["options.github.permissionDenied"],
        );
      });
      expect(sentTypes()).not.toContain("GITHUB_START_AUTH");
      expect(tabsCreate).not.toHaveBeenCalled();
      expect(byId<HTMLButtonElement>("github-connect").disabled).toBe(false);
    });

    it("signs in on GitHub's own page once allowed", async () => {
      await loadOptionsPage();
      sendMessage.mockClear();

      byId<HTMLButtonElement>("github-connect").click();

      await vi.waitFor(() => {
        expect(tabsCreate).toHaveBeenCalledWith({
          url: "https://github.com/login/device",
        });
      });
      expect(sentTypes()).toEqual(["GITHUB_GET_STATUS", "GITHUB_START_AUTH"]);
      expect(byId("github-overlay-code").textContent).toBe("ABCD-1234");
      expect(byId("github-overlay").classList.contains("open")).toBe(true);
    });

    it("brings back a connection that only lacked the permission", async () => {
      await loadOptionsPage();
      sendMessage.mockClear();
      githubStatus = { connected: true, login: "octocat" };

      byId<HTMLButtonElement>("github-connect").click();

      await vi.waitFor(() => {
        expect(byId("github-status").textContent).toBe("Connected as octocat");
      });
      expect(sentTypes()).toEqual(["GITHUB_GET_STATUS"]);
      expect(tabsCreate).not.toHaveBeenCalled();
      expect(byId("github-disconnect").hidden).toBe(false);
    });
  });

  describe("automatic backup", () => {
    it("is turned on for this computer, apart from the synced settings", async () => {
      await loadOptionsPage();

      expect(byId("backup-details").hidden).toBe(true);

      const toggle = byId<HTMLInputElement>("backupEnabled");

      toggle.checked = true;
      toggle.dispatchEvent(new Event("change", { bubbles: true }));

      await vi.waitFor(() =>
        expect(localStored.autoBackup).toEqual({
          enabled: true,
          every: "day",
          target: "downloads",
          repo: "",
          format: "html",
          chats: "all",
        }),
      );
      expect(byId("backup-details").hidden).toBe(false);
      expect(storageSet).not.toHaveBeenCalled();
    });

    it("keeps only the chats chosen in the popup, and says how many", async () => {
      localStored = {
        autoBackup: { enabled: true },
        autoBackupChosen: { "chatgpt.com/c/1": "One", "claude.ai/chat/2": "Two" },
      };

      await loadOptionsPage();

      expect(byId("backupChatsRow").hidden).toBe(true);
      commit(byId<HTMLInputElement>("backupChats"), "chosen");

      await vi.waitFor(() => expect(localStored.autoBackup).toMatchObject({ chats: "chosen" }));
      await vi.waitFor(() =>
        expect(byId("backupChatsNote").textContent).toBe(
          en["options.backup.chats.note"].replace("{{count}}", "2"),
        ),
      );
      expect(byId("backupChatsRow").hidden).toBe(false);
    });

    it("offers only private GitHub repositories", async () => {
      githubStatus = { connected: true, login: "octocat" };
      githubRepos = [
        { full_name: "octocat/chats", private: true },
        { full_name: "octocat/site", private: false },
      ];
      localStored = {
        autoBackup: { enabled: true, target: "github", repo: "octocat/chats" },
      };

      await loadOptionsPage();

      const select = byId<HTMLSelectElement>("backupRepo");

      await vi.waitFor(() =>
        expect([...select.options].map((option) => option.value)).toEqual([
          "",
          "octocat/chats",
        ]),
      );
      expect(select.value).toBe("octocat/chats");
      expect(byId("backupRepoRow").hidden).toBe(false);
    });

    it("says why it was turned off, and stays quiet before it ever ran", async () => {
      await loadOptionsPage();

      expect(byId("backupStatusRow").hidden).toBe(true);

      localStored = {
        autoBackup: { enabled: false },
        autoBackupStatus: { error: en["backup.error.saveAs"], sites: {} },
      };

      await loadOptionsPage();

      expect(byId("backup-details").hidden).toBe(true);
      expect(byId("backupStatusRow").hidden).toBe(false);
      expect(byId("backupProblems").textContent).toBe(en["backup.error.saveAs"]);
    });

    it("shows what the last backup saved and what went wrong", async () => {
      localStored = {
        autoBackup: { enabled: true },
        autoBackupStatus: {
          at: new Date(2026, 9, 8, 14, 3).getTime(),
          saved: 3,
          failed: 1,
          sites: { claude: { at: 1, error: "Sign in to Claude first." } },
        },
      };

      await loadOptionsPage();

      expect(byId("backupStatus").textContent).toMatch(/Chats saved: 3$/);
      expect(
        [...byId("backupProblems").children].map((item) => item.textContent),
      ).toEqual([
        "Chats not saved: 1. They'll be tried again next time.",
        "Claude: Sign in to Claude first.",
      ]);
    });
  });

  it("uses only translation keys that exist", () => {
    const keys = [
      ...OPTIONS_HTML.matchAll(/data-(?:i18n(?:-[a-z-]+)?|help|tip)="([^"]+)"/g),
    ].map((match) => match[1]);

    expect(keys.length).toBeGreaterThan(0);

    for (const key of keys) {
      expect(en).toHaveProperty([key]);
    }
  });
});

describe("options page: Google's image server (Gemini pictures)", () => {
  const GOOGLE = "https://*.googleusercontent.com/*";

  it("offers to allow it only while pictures are included and it isn't allowed", async () => {
    await loadOptionsPage({ downloadImagesLocally: false });

    expect(byId("googleImagesAccess").hidden).toBe(true);

    byId<HTMLInputElement>("downloadImagesLocally").click();
    await vi.waitFor(() => {
      expect(byId("googleImagesAccess").hidden).toBe(false);
    });

    permissionsRequest.mockImplementationOnce(async () => {
      grantedOrigins.push(GOOGLE);
      return true;
    });
    byId<HTMLButtonElement>("googleImagesAccessButton").click();

    expect(permissionsRequest).toHaveBeenCalledWith({ origins: [GOOGLE] });
    await vi.waitFor(() => {
      expect(byId("googleImagesAccess").hidden).toBe(true);
    });
  });

  it("stays offered when the person says no", async () => {
    await loadOptionsPage({ downloadImagesLocally: true });
    await vi.waitFor(() => {
      expect(byId("googleImagesAccess").hidden).toBe(false);
    });

    permissionsRequest.mockImplementationOnce(async () => false);
    byId<HTMLButtonElement>("googleImagesAccessButton").click();
    await vi.advanceTimersByTimeAsync(10);

    expect(byId("googleImagesAccess").hidden).toBe(false);
  });
});

describe("options page: Google Drive", () => {
  const REDIRECT = "https://abcdefghijklmnop.chromiumapp.org/";
  let drive: ReturnType<typeof fakeDrive>;

  beforeEach(() => {
    drive = fakeDrive();
  });

  /* identity: whether the browser's sign-in API is there already (Firefox) or optional (Chrome) */
  async function loadWithGoogle(identity: boolean): Promise<void> {
    await loadOptionsPage();
    vi.stubGlobal("fetch", drive.fetch);
    (await import("../src/cloud-destinations")).GOOGLE_OAUTH.clientId = "client-1";

    if (identity) {
      (globalThis as unknown as { chrome: Record<string, unknown> }).chrome.identity = {
        getRedirectURL: () => REDIRECT,
        launchWebAuthFlow: googleSignIn(REDIRECT, () => "tok1"),
      };
    }
  }

  it("signs in from the click once Google's host is allowed, then offers copies of downloads", async () => {
    await loadWithGoogle(true);

    await vi.waitFor(() =>
      expect(byId("drive-status").textContent).toBe(en["options.notion.statusDisconnected"]),
    );
    expect(byId("drive-copies-row").hidden).toBe(true);

    byId<HTMLButtonElement>("drive-connect").click();

    expect(permissionsRequest).toHaveBeenCalledWith({
      origins: ["https://www.googleapis.com/*"],
    });
    await vi.waitFor(() =>
      expect(byId("drive-status").textContent).toBe("Connected as me@example.com"),
    );
    expect(byId("drive-connect").hidden).toBe(true);
    expect(byId("drive-disconnect").hidden).toBe(false);
    expect(byId("drive-copies-row").hidden).toBe(false);
    expect(localStored.googleDrive).toMatchObject({ token: "tok1", account: "me@example.com" });

    const copies = byId<HTMLInputElement>("driveCopies");

    copies.checked = true;
    copies.dispatchEvent(new Event("change", { bubbles: true }));

    await vi.waitFor(() => expect(localStored.googleDriveCopies).toBe(true));
    // Kept on this computer, apart from the synced settings
    await vi.runOnlyPendingTimersAsync();
    expect(storageSet).not.toHaveBeenCalled();

    byId<HTMLButtonElement>("drive-disconnect").click();

    await vi.waitFor(() =>
      expect(byId("drive-status").textContent).toBe(en["options.notion.statusDisconnected"]),
    );
    expect(localStored.googleDrive).toBeUndefined();
    expect(byId("drive-copies-row").hidden).toBe(true);
  });

  it("asks for the browser's sign-in API too where it's optional, and says when it's refused", async () => {
    allowGithub = false;
    await loadWithGoogle(false);
    chrome.runtime.getManifest = () =>
      ({ version: "3.3.0", optional_permissions: ["identity"] }) as chrome.runtime.Manifest;

    byId<HTMLButtonElement>("drive-connect").click();

    expect(permissionsRequest).toHaveBeenCalledWith({
      origins: ["https://www.googleapis.com/*"],
      permissions: ["identity"],
    });
    await vi.waitFor(() =>
      expect(byId("drive-error").textContent).toBe(en["options.drive.permissionDenied"]),
    );
    expect(byId("drive-error-row").hidden).toBe(false);
    expect(drive.fetch).not.toHaveBeenCalled();
    expect(localStored.googleDrive).toBeUndefined();
  });

  it("says Google Drive can't be used where the browser has no sign-in API to ask for", async () => {
    await loadWithGoogle(false);

    byId<HTMLButtonElement>("drive-connect").click();

    await vi.waitFor(() =>
      expect(byId("drive-error").textContent).toBe(en["drive.error.notSetUp"]),
    );
    expect(permissionsRequest).not.toHaveBeenCalled();
  });

  it("backs up as Google Docs: no file type to pick, and a link to connect first", async () => {
    localStored = { autoBackup: { enabled: true, target: "google-drive" } };
    await loadWithGoogle(true);

    expect(byId("backupFormatRow").hidden).toBe(true);
    expect(byId("backupDriveRow").hidden).toBe(false);
    await vi.waitFor(() =>
      expect(byId("backupDriveNote").textContent).toContain(en["options.backup.drive.connect"]),
    );
    expect(byId("backupDriveNote").querySelector("a")?.getAttribute("href")).toBe("#google-drive");

    byId<HTMLButtonElement>("drive-connect").click();

    await vi.waitFor(() =>
      expect(byId("backupDriveNote").textContent).toBe(
        en["options.backup.drive.note"].replace("{{folder}}", "AI Exporter backup/…"),
      ),
    );
  });
});

describe("options page: Drime Cloud", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) =>
      (init.headers as Record<string, string>).Authorization === "Bearer good-token"
        ? new Response(JSON.stringify({ user: { email: "me@example.com" }, status: "success" }))
        : new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 }),
    );
  });

  async function loadWithFetch(): Promise<void> {
    await loadOptionsPage();
    vi.stubGlobal("fetch", fetchMock);
  }

  it("connects with a pasted token after the hosts are allowed, and disconnects", async () => {
    await loadWithFetch();

    expect(byId("drime-status").textContent).toBe(en["options.notion.statusDisconnected"]);
    expect(byId("drime-key").hidden).toBe(false);

    byId<HTMLInputElement>("drime-token").value = "  good-token ";
    byId<HTMLButtonElement>("drime-token-save").click();

    expect(permissionsRequest).toHaveBeenCalledWith({
      origins: ["https://app.drime.cloud/*", "https://*.r2.cloudflarestorage.com/*"],
    });
    await vi.waitFor(() => {
      expect(byId("drime-status").textContent).toBe("Connected as me@example.com");
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://app.drime.cloud/api/v1/users/me",
      expect.objectContaining({ method: "GET" }),
    );
    expect(localStored).toMatchObject({ drimeToken: "good-token", drimeAccount: "me@example.com" });
    expect(byId<HTMLInputElement>("drime-token").value).toBe("");
    expect(byId("drime-key").hidden).toBe(true);
    expect(byId("drime-disconnect").hidden).toBe(false);

    byId<HTMLButtonElement>("drime-disconnect").click();
    await vi.waitFor(() => {
      expect(byId("drime-status").textContent).toBe(en["options.notion.statusDisconnected"]);
    });
    expect(localStored.drimeToken).toBeUndefined();
  });

  it("keeps nothing when Drime turns the token down", async () => {
    await loadWithFetch();

    byId<HTMLInputElement>("drime-token").value = "bad-token";
    byId<HTMLButtonElement>("drime-token-save").click();

    await vi.waitFor(() => {
      expect(byId("drime-key-error").hidden).toBe(false);
    });
    expect(byId("drime-key-error").textContent).toBe("Drime Cloud didn't accept the token.");
    expect(localStored.drimeToken).toBeUndefined();
    expect(byId<HTMLButtonElement>("drime-token-save").disabled).toBe(false);
  });

  it("asks Drime nothing when the hosts aren't allowed", async () => {
    allowGithub = false;
    await loadWithFetch();

    byId<HTMLInputElement>("drime-token").value = "good-token";
    byId<HTMLButtonElement>("drime-token-save").click();

    await vi.waitFor(() => {
      expect(byId("drime-key-error").textContent).toBe(en["options.drime.permissionDenied"]);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStored.drimeToken).toBeUndefined();
  });

  it("shows who it's connected as when the page opens", async () => {
    localStored = { drimeToken: "good-token", drimeAccount: "me@example.com" };
    await loadWithFetch();

    await vi.waitFor(() => {
      expect(byId("drime-status").textContent).toBe("Connected as me@example.com");
    });
    expect(byId("drime-key").hidden).toBe(true);
  });
});
