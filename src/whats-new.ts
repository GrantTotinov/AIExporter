import { loadSettings } from "./settings.ts";
import { applyTranslations, getLocale, initI18n, t } from "./i18n.ts";
import { RELEASE_NOTES, WHATS_NEW_OFF_KEY } from "./release-notes.ts";

/*
 * The What's new window background.ts opens after an update: the
 * release notes of the running version, in the person's language,
 * and a box that turns the window off for later updates.
 */

const title = document.getElementById("title") as HTMLHeadingElement;
const notes = document.getElementById("notes") as HTMLUListElement;
const showAfterUpdates = document.getElementById(
  "show-after-updates",
) as HTMLInputElement;

showAfterUpdates.addEventListener("change", () => {
  void (showAfterUpdates.checked
    ? chrome.storage.local.remove(WHATS_NEW_OFF_KEY)
    : chrome.storage.local.set({ [WHATS_NEW_OFF_KEY]: true }));
});

document.getElementById("close")?.addEventListener("click", () => window.close());

async function init(): Promise<void> {
  const settings = await loadSettings();

  if (settings.theme !== "system") {
    document.documentElement.dataset.theme = settings.theme;
  }

  await initI18n();
  applyTranslations();
  document.documentElement.lang = getLocale();

  const version = chrome.runtime.getManifest().version;
  const notesByLocale = RELEASE_NOTES[version];

  title.textContent = t("whatsNew.title", { version });
  document.title = `${title.textContent} - AI Exporter`;
  notes.replaceChildren(
    ...(notesByLocale?.[getLocale()] ?? notesByLocale?.en ?? []).map(
      ([heading, text]) => {
        const item = document.createElement("li");
        const strong = document.createElement("strong");
        const span = document.createElement("span");

        strong.textContent = heading;
        span.textContent = text;
        item.append(strong, span);

        return item;
      },
    ),
  );

  const stored = await chrome.storage.local.get(WHATS_NEW_OFF_KEY);

  showAfterUpdates.checked = stored[WHATS_NEW_OFF_KEY] !== true;
}

void init();
