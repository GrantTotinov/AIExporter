/*
 * =========================================================
 * AI Exporter - dom-conversation.ts
 * =========================================================
 *
 * Reads a conversation from the page itself, for the sites whose
 * web apps have no API AI Exporter can read it from: Mistral's Le
 * Chat (chat.mistral.ai), Meta AI (www.meta.ai) and Google Search's
 * AI Mode. They show the whole conversation on the page, each
 * message an element that says whose it is:
 *
 *   Le Chat   [data-message-author-role="user" | "assistant"],
 *             the reply's answer in [data-message-part-type="answer"]
 *   Meta AI   [data-message-id$="_user" | "_assistant"]
 *   AI Mode   a question is a level-2 heading, the answer after it
 *             [data-container-id="main-col"], and the pages it drew
 *             on the cards of the turn's [data-container-id="rhs-col"]
 *             (see the aimode rules below)
 *   Gemini    app-chat-turns-user, and app-chat-turns-agent's
 *   Enterprise  .agent-response (enterprise.gemini.google.com)
 *
 * A question is taken as the person typed it (the page's own line
 * breaks), and a reply turned back into the Markdown the other
 * sites' APIs answer with (see elementToMarkdown): headings,
 * lists, tables, code blocks with their language, links, and
 * formulas as their LaTeX.
 *
 * Imported only by content.ts, so Rollup inlines it into
 * content.js - see the top of claude-conversation.ts.
 */
import type { ReplySource } from "./reply-sources.ts";
import type { SiteMessage, SiteMessagePart } from "./site-json.ts";

export type DomSite = "mistral" | "meta" | "aimode" | "geminienterprise";

interface DomSiteRules {
  messages: string;
  role(element: Element): "user" | "assistant" | null;
  content(element: Element, role: "user" | "assistant"): Element;
  /* Parts of a reply that aren't its text: status lines, citations' pills... */
  skip: string;
  /* A code block whose label - its language first - has more words */
  codeBlocks?: string;
  /* Links relative to the page are kept, made whole */
  relativeLinks?: boolean;
  /* Only questions an answer follows count (others are page headings) */
  answeredOnly?: boolean;
  /* A block of links side by side, one per line (AI Mode's follow-ups) */
  linkLists?: boolean;
  /*
   * Blocks and hidden parts as the page lays them out, not by their
   * tags: AI Mode wraps pieces of a sentence in <div>s it shows inline
   * (display: contents), and keeps hidden copies of names in it.
   */
  layout?: boolean;
  /* Text that looks like a button: AI Mode's names you can click for more */
  keep?: string;
  /* The pages a reply drew on, shown beside it rather than in it */
  sources?(reply: Element): ReplySource[];
}

const AI_MODE_ANSWER = '[data-container-id="main-col"]';

/*
 * AI Mode's source cards: a link named after its page, through
 * Google's own redirect (/goto?url=...), which sends anyone who
 * follows it on to the page - the page's own address isn't on the
 * page. ponytail: the redirect link is kept as it is; read the
 * address out of the page's data if Google ever puts it there.
 */
function aiModeSources(reply: Element): ReplySource[] {
  const cards = reply
    .closest('[data-scope-id="turn"]')
    ?.querySelector('[data-container-id="rhs-col"]');
  const sources = new Map<string, ReplySource>();

  for (const link of Array.from(cards?.querySelectorAll("a[href]") ?? [])) {
    const url = linkTarget(link.getAttribute("href"), link.baseURI);
    const title = (link.getAttribute("aria-label") ?? link.textContent ?? "").replace(/\s+/g, " ").trim();

    if (url && title && !sources.has(url)) {
      sources.set(url, { title, url });
    }
  }

  return [...sources.values()];
}

const RULES: Record<DomSite, DomSiteRules> = {
  mistral: {
    messages: "[data-message-author-role]",
    role: (element) => {
      const role = element.getAttribute("data-message-author-role");

      return role === "user" || role === "assistant" ? role : null;
    },
    content: (element, role) =>
      (role === "user"
        ? element.querySelector(".select-text")
        : element.querySelector('[data-message-part-type="answer"]')) ?? element,
    skip: "",
  },
  meta: {
    messages: '[data-message-id$="_user"], [data-message-id$="_assistant"]',
    role: (element) => {
      const id = element.getAttribute("data-message-id") ?? "";

      return id.endsWith("_user") ? "user" : id.endsWith("_assistant") ? "assistant" : null;
    },
    content: (element, role) =>
      (role === "user"
        ? element.querySelector('[data-slot="text"].text-response, .whitespace-pre-wrap')
        : null) ?? element,
    skip: [
      '[data-testid="citation-pill"]',
      '[data-testid="thinking-status"]',
      '[data-streamdown="code-block-header"]',
    ].join(", "),
  },
  /*
   * Google marks what its own Copy leaves out with data-ignore-copy:
   * the screen-reader heading over an answer, the source chips
   * ("Wikipedia +1"), the cards beside it. The note under an answer
   * ("AI responses may include mistakes") and its buttons are
   * [data-xid="Gd7Hsc"], the picture strip [data-viewer-group], the
   * screen-reader words around a highlight ("[Highlight start]")
   * .iMqumd, as the exporters of AI Mode found too. A
   * question's text is in [jsname="y5v2y"], without the "You said:"
   * a reopened thread puts in front of it for screen readers.
   */
  aimode: {
    messages: `[role="heading"][aria-level="2"], h2, ${AI_MODE_ANSWER}`,
    role: (element) =>
      element.matches(AI_MODE_ANSWER)
        ? "assistant"
        : element.closest('[data-subtree="aimc"], [data-container-id="rhs-col"]')
          ? null
          : "user",
    content: (element, role) =>
      (role === "user" ? element.querySelector('[jsname="y5v2y"]') : null) ?? element,
    skip: [
      '[data-ignore-copy]:not([data-ignore-copy="false"])',
      '[data-xid="Gd7Hsc"]',
      "[data-viewer-group]",
      ".iMqumd",
    ].join(", "),
    codeBlocks: ".aiModeUiCodeBlock__Container",
    relativeLinks: true,
    answeredOnly: true,
    linkLists: true,
    layout: true,
    keep: 'span[role="button"]',
    sources: aiModeSources,
  },
  /*
   * enterprise.gemini.google.com, as the open-source drivers of its
   * page read it (Dec 2026): a question's turn, and the answer in
   * the agent's turn - its text in .msg-text, its buttons in a
   * footer. ponytail: taken from those drivers, not a page seen
   * here; a page that doesn't match finds no messages and says so.
   */
  geminienterprise: {
    messages: "app-chat-turns-user, app-chat-turns-agent .agent-response",
    role: (element) => (element.matches("app-chat-turns-user") ? "user" : "assistant"),
    content: (element) => element.querySelector(".msg-text") ?? element,
    skip: "app-chat-turns-response-footer",
  },
};

/* Never part of a message's text */
const ALWAYS_SKIP = [
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "button",
  "input",
  "textarea",
  "select",
  "[role='button']",
  "[aria-hidden='true']",
].join(", ");

/*
 * ---------------------------------------------------------
 * HTML TO MARKDOWN
 * ---------------------------------------------------------
 */

/* Where an image goes in the text, until it's made a part of its own */
const IMAGE_OPEN = "";
const IMAGE_CLOSE = "";

interface Context {
  skip: string;
  keep: string;
  codeBlocks: string;
  linkLists: boolean;
  layout: boolean;
  /* The address relative links are read against; "" drops them */
  base: string;
  images: { url: string; alt: string }[];
}

interface Output {
  blocks: string[];
  line: string;
}

const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "dd",
  "details",
  "div",
  "dl",
  "dt",
  "figcaption",
  "figure",
  "footer",
  "header",
  "main",
  "nav",
  "section",
  "summary",
]);

function flush(out: Output): void {
  const line = out.line
    .replace(/ {2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .trim();

  if (line) {
    out.blocks.push(line);
  }

  out.line = "";
}

function isSkipped(element: Element, context: Context): boolean {
  return (
    (element.matches(ALWAYS_SKIP) && !(context.keep !== "" && element.matches(context.keep))) ||
    (context.skip !== "" && element.matches(context.skip)) ||
    (context.layout && displayOf(element) === "none")
  );
}

/* How the page shows an element ("block", "inline", "none"...); "" when it can't tell */
function displayOf(element: Element): string {
  try {
    return element.ownerDocument.defaultView?.getComputedStyle(element).display ?? "";
  } catch {
    return "";
  }
}

/* A block element the page shows as part of the line around it */
function showsInline(element: Element, context: Context): boolean {
  if (!context.layout) {
    return false;
  }

  const display = displayOf(element);

  return display === "contents" || display.startsWith("inline");
}

/* A <span> the page shows on lines of its own (AI Mode's suggested questions) */
function showsBlock(element: Element, context: Context): boolean {
  return context.layout && /^(?:block|flex|grid|flow-root|list-item|table)$/.test(displayOf(element));
}

/*
 * A web address worth linking to; Meta AI's redirects are unwrapped.
 * A relative one only counts with a `base` to read it against.
 */
function linkTarget(href: string | null, base = ""): string | null {
  if (!href) {
    return null;
  }

  try {
    const url = new URL(href, base || "https://invalid.example/");

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    if (/^l\.(?:meta\.ai|facebook\.com|instagram\.com)$/.test(url.hostname)) {
      return linkTarget(url.searchParams.get("u"));
    }

    return url.hostname === "invalid.example" ? null : url.href;
  } catch {
    return null;
  }
}

/*
 * A formula's LaTeX, as KaTeX and MathJax keep it for screen
 * readers, or AI Mode in data-xpm-latex: on the formula when it
 * draws it in pieces, each with its own, otherwise on its picture
 */
function texOf(element: Element): string | null {
  const annotation = element.querySelector('annotation[encoding="application/x-tex"]');
  const tex =
    annotation?.textContent?.trim() ||
    element.getAttribute("data-latex")?.trim() ||
    element.getAttribute("data-xpm-latex")?.trim() ||
    element.querySelector("[data-xpm-latex]")?.getAttribute("data-xpm-latex")?.trim();

  return tex || null;
}

function isDisplayMath(element: Element, context: Context): boolean {
  return (
    element.matches(".katex-display") ||
    element.closest(".katex-display") !== null ||
    element.getAttribute("display") === "true" ||
    element.getAttribute("display") === "block" ||
    (element.matches('[data-xpm-copy-root]:not([data-xpm-math-type="inline"])') &&
      standsAlone(element, context))
  );
}

/*
 * AI Mode marks some formulas in a sentence "block" too
 * (data-xpm-math-type): a formula on its own line is the only thing
 * in the block the page lays it out in.
 */
function standsAlone(element: Element, context: Context): boolean {
  let box = element.parentElement;

  while (box && showsInline(box, context)) {
    box = box.parentElement;
  }

  const text = (node: Element) => (node.textContent ?? "").replace(/[\s\u2060]/g, "");

  return box !== null && text(box) === text(element);
}

function wrapInline(marker: string, text: string): string {
  const trimmed = text.trim();

  // Bold in bold stays bold once: "**x**", not "****x****". And a
  // bold ":" after a word stays plain: Markdown shows "word**:**" as is.
  if (
    !/[\p{L}\p{N}]/u.test(trimmed) ||
    (marker.length > 1 && trimmed.startsWith(marker) && trimmed.endsWith(marker))
  ) {
    return text;
  }

  const lead = text.match(/^\s*/)?.[0] ?? "";
  const tail = text.match(/\s*$/)?.[0] ?? "";

  return `${lead}${marker}${trimmed}${marker}${tail}`;
}

function inlineCode(text: string): string {
  const fence = text.includes("`") ? "``" : "`";

  return `${fence}${fence === "``" ? " " : ""}${text}${fence === "``" ? " " : ""}${fence}`;
}

/* The element's inline content, as one line of Markdown */
function inline(element: Element, context: Context): string {
  const out: Output = { blocks: [], line: "" };

  walkChildren(element, out, context);
  flush(out);

  return out.blocks.join(" ");
}

/* The element's content, as Markdown blocks */
function blocks(element: Element, context: Context): string[] {
  const out: Output = { blocks: [], line: "" };

  walkChildren(element, out, context);
  flush(out);

  return out.blocks;
}

/*
 * What an element shows: its shadow root's content when it has an
 * open one (a web component), the nodes put into a <slot>.
 */
function shownChildren(element: Element): Node[] {
  if (element.tagName.toLowerCase() === "slot") {
    const assigned = (element as HTMLSlotElement).assignedNodes?.({ flatten: true }) ?? [];

    if (assigned.length > 0) {
      return assigned;
    }
  }

  return Array.from((element.shadowRoot ?? element).childNodes);
}

function walkChildren(element: Element, out: Output, context: Context): void {
  for (const child of shownChildren(element)) {
    walk(child, out, context);
  }
}

/*
 * The text in an element outside its <pre> and the parts that are
 * skipped anyway (a code block's copy button).
 */
function textOutside(element: Element, pre: Element, context: Context): string {
  let text = "";

  for (const child of Array.from(element.childNodes)) {
    if (child === pre) {
      continue;
    }

    if (child.nodeType === 3) {
      text += child.textContent ?? "";
    } else if (child.nodeType === 1 && !isSkipped(child as Element, context)) {
      text += ` ${textOutside(child as Element, pre, context)} `;
    }
  }

  return text;
}

const LANGUAGE = /^[A-Za-z][\w+#.-]{0,23}$/;

function languageOf(root: Element, pre: Element, label: string): string {
  const code = pre.querySelector("code");
  const fromClass = [code, pre]
    .map((element) => element?.className.match(/(?:^|\s)(?:language|lang)-([\w+#.-]+)/)?.[1])
    .find(Boolean);
  const fromData = [pre, root, root.querySelector("[data-language]")]
    .map((element) => element?.getAttribute("data-language"))
    .find((value) => value && LANGUAGE.test(value));

  return (fromClass ?? fromData ?? (LANGUAGE.test(label) ? label : "")).toLowerCase();
}

function codeBlock(root: Element, pre: Element, label: string): string {
  const text = ((pre.querySelector("code") ?? pre).textContent ?? "").replace(/\n$/, "");
  let fence = "```";

  while (text.includes(fence)) {
    fence += "`";
  }

  return `${fence}${languageOf(root, pre, label)}\n${text}\n${fence}`;
}

/*
 * A code block's wrapper - its <pre>, a label with the language and
 * buttons - is written as just the code block. Anything else with
 * text besides its <pre> is walked as usual.
 */
function asCodeWrapper(element: Element, context: Context): string | null {
  const pres = element.querySelectorAll("pre");

  if (pres.length !== 1) {
    return null;
  }

  const label = textOutside(element, pres[0], context).replace(/\s+/g, " ").trim();

  if (label === "" || LANGUAGE.test(label)) {
    return codeBlock(element, pres[0], label);
  }

  // "python Use code with caution." - the language, then a note
  if (context.codeBlocks && element.matches(context.codeBlocks)) {
    const language = label.split(" ")[0];

    return codeBlock(element, pres[0], LANGUAGE.test(language) ? language : "");
  }

  return null;
}

/*
 * A block that holds only links side by side - AI Mode's follow-up
 * questions ("Climbing routes from Vihren Hut", "The top 5 peaks"),
 * which it draws one per line - as a list. A link in a sentence
 * ("Are you looking for hiking routes, or ...") has text around it,
 * so it stays in the sentence.
 */
function linkList(element: Element, context: Context): string | null {
  const nodes = shownChildren(element).filter(
    (node) => node.nodeType === 1 || (node.textContent ?? "").trim() !== "",
  );
  const isLink = (node: Node) =>
    node.nodeType === 1 &&
    ((node as Element).matches('[role="link"], a') || (node as Element).querySelector('[role="link"]') !== null);

  if (nodes.length < 2 || !nodes.every(isLink)) {
    return null;
  }

  const items = nodes.map((node) => inline(node as Element, context).trim()).filter(Boolean);

  return items.length > 1 ? items.map((item) => `- ${item}`).join("\n") : null;
}

function list(element: Element, context: Context): string {
  const ordered = element.tagName.toLowerCase() === "ol";
  let number = Number(element.getAttribute("start")) || 1;
  const items: string[] = [];

  for (const item of Array.from(element.children)) {
    if (item.tagName.toLowerCase() !== "li" || isSkipped(item, context)) {
      continue;
    }

    const lines = blocks(item, context).join("\n").split("\n");

    // An item with nothing to show (a spacer, a hidden chip)
    if (!lines.join("").trim()) {
      continue;
    }

    const marker = ordered ? `${number++}.` : "-";
    const indent = " ".repeat(marker.length + 1);

    items.push(
      [`${marker} ${lines[0] ?? ""}`.trimEnd(), ...lines.slice(1).map((line) => (line ? indent + line : line))].join(
        "\n",
      ),
    );
  }

  return items.join("\n");
}

function tableCell(cell: Element, context: Context): string {
  return inline(cell, context).replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}

function markdownTable(cells: string[][]): string {
  if (cells.length === 0) {
    return "";
  }

  const width = Math.max(...cells.map((row) => row.length));
  const line = (row: string[]) =>
    `| ${Array.from({ length: width }, (_, index) => row[index] ?? "").join(" | ")} |`;

  return [
    line(cells[0]),
    `| ${Array.from({ length: width }, () => "---").join(" | ")} |`,
    ...cells.slice(1).map(line),
  ].join("\n");
}

function table(element: Element, context: Context): string {
  const rows = Array.from(element.querySelectorAll("tr")).filter(
    (row) => row.closest("table") === element,
  );

  return markdownTable(
    rows
      .map((row) =>
        Array.from(row.children)
          .filter((cell) => /^t[hd]$/i.test(cell.tagName))
          .map((cell) => tableCell(cell, context)),
      )
      .filter((row) => row.length > 0),
  );
}

/*
 * A table drawn with ARIA roles instead of <table>: its rows, or -
 * when it lists only cells - the cells, as many to a row as it has
 * column headers.
 */
function ariaTable(element: Element, context: Context): string {
  const rows = Array.from(element.querySelectorAll('[role="row"]'));

  if (rows.length > 0) {
    return markdownTable(
      rows.map((row) =>
        Array.from(row.querySelectorAll('[role="columnheader"], [role="cell"], [role="gridcell"]')).map(
          (cell) => tableCell(cell, context),
        ),
      ),
    );
  }

  const headers = Array.from(element.querySelectorAll('[role="columnheader"]'));
  const cells = Array.from(element.querySelectorAll('[role="cell"], [role="gridcell"]'));
  const width = headers.length;

  if (width === 0) {
    return "";
  }

  const body: string[][] = [];

  for (let start = 0; start < cells.length; start += width) {
    body.push(cells.slice(start, start + width).map((cell) => tableCell(cell, context)));
  }

  return markdownTable([headers.map((cell) => tableCell(cell, context)), ...body]);
}

function walk(node: Node, out: Output, context: Context): void {
  if (node.nodeType === 3) {
    // Not the invisible word joiners AI Mode puts after its formulas
    out.line += (node.textContent ?? "").replace(/\s+/g, " ").replace(/\u2060/g, "");
    return;
  }

  if (node.nodeType !== 1) {
    return;
  }

  const element = node as Element;
  const tag = element.tagName.toLowerCase();

  // Formulas first: KaTeX hides its drawing from screen readers.
  if (element.matches(".katex, .katex-display, mjx-container, math, [data-xpm-copy-root]")) {
    const tex = texOf(element);

    if (tex) {
      if (isDisplayMath(element, context)) {
        flush(out);
        out.blocks.push(`\\[${tex}\\]`);
      } else {
        out.line += `\\(${tex}\\)`;
      }

      return;
    }
  }

  if (isSkipped(element, context)) {
    return;
  }

  // Le Chat keeps the table it draws as HTML in an attribute.
  const tableHtml = element.getAttribute("data-rich-table-inner-html");

  if (tableHtml) {
    const parsed = new DOMParser().parseFromString(tableHtml, "text/html").querySelector("table");

    flush(out);
    out.blocks.push(parsed ? table(parsed, context) : "");
    return;
  }

  if (element.getAttribute("role") === "table") {
    flush(out);
    out.blocks.push(ariaTable(element, context));
    return;
  }

  // A heading, or an element that says it's one (AI Mode's are divs)
  const level = /^h[1-6]$/.test(tag)
    ? Number(tag[1])
    : element.getAttribute("role") === "heading"
      ? Number(element.getAttribute("aria-level"))
      : 0;

  if (level >= 1 && level <= 6) {
    flush(out);
    out.blocks.push(`${"#".repeat(level)} ${inline(element, context)}`);
    return;
  }

  switch (tag) {
    case "br":
      out.line += "\n";
      return;
    case "hr":
      flush(out);
      out.blocks.push("---");
      return;
    case "pre": {
      // Le Chat wraps a whole code block - its label, buttons and
      // the <pre> with the code - in another <pre>.
      const inner = element.querySelector("pre") ?? element;
      const label =
        inner === element ? "" : textOutside(element, inner, context).replace(/\s+/g, " ").trim();

      flush(out);
      out.blocks.push(codeBlock(element, inner, LANGUAGE.test(label) ? label : ""));
      return;
    }
    case "ul":
    case "ol":
      flush(out);
      out.blocks.push(list(element, context));
      return;
    case "table":
      flush(out);
      out.blocks.push(table(element, context));
      return;
    case "blockquote":
      flush(out);
      out.blocks.push(
        blocks(element, context)
          .join("\n\n")
          .split("\n")
          .map((line) => (line ? `> ${line}` : ">"))
          .join("\n"),
      );
      return;
    case "p":
      if (showsInline(element, context)) {
        walkChildren(element, out, context);
        return;
      }

      flush(out);
      walkChildren(element, out, context);
      flush(out);
      return;
    case "strong":
    case "b":
      // Bold in a bold sentence is the sentence's bold
      out.line += element.parentElement?.closest("strong, b")
        ? inline(element, context)
        : wrapInline("**", inline(element, context));
      return;
    case "em":
    case "i":
      out.line += wrapInline("*", inline(element, context));
      return;
    case "del":
    case "s":
    case "strike":
      out.line += wrapInline("~~", inline(element, context));
      return;
    case "code":
      out.line += inlineCode((element.textContent ?? "").replace(/\s+/g, " "));
      return;
    case "a": {
      const text = inline(element, context).trim();
      const target = linkTarget(element.getAttribute("href"), context.base);

      out.line += target && text ? `[${text.replace(/[[\]]/g, "")}](${target})` : text;
      return;
    }
    case "img": {
      const url = linkTarget(element.getAttribute("src"));
      const width = Number(element.getAttribute("width"));
      const height = Number(element.getAttribute("height"));

      // Icons (a source's favicon) aren't the reply's pictures.
      if (url && !(width > 0 && width < 32) && !(height > 0 && height < 32)) {
        context.images.push({ url, alt: element.getAttribute("alt") ?? "" });
        out.line += `${IMAGE_OPEN}${context.images.length - 1}${IMAGE_CLOSE}`;
      }

      return;
    }
  }

  if (
    (BLOCK_TAGS.has(tag) && !showsInline(element, context)) ||
    (tag === "span" && showsBlock(element, context))
  ) {
    const wrapped = asCodeWrapper(element, context);
    const links = context.linkLists ? linkList(element, context) : null;

    flush(out);

    if (wrapped !== null) {
      out.blocks.push(wrapped);
    } else if (links !== null) {
      out.blocks.push(links);
    } else {
      walkChildren(element, out, context);
      flush(out);
    }

    return;
  }

  walkChildren(element, out, context);
}

/*
 * A reply's Markdown, and the pictures in it, each where a
 * "n" marks it.
 */
export function elementToMarkdown(
  element: Element,
  skip = "",
  options: {
    codeBlocks?: string;
    relativeLinks?: boolean;
    linkLists?: boolean;
    layout?: boolean;
    keep?: string;
  } = {},
): { markdown: string; images: { url: string; alt: string }[] } {
  const context: Context = {
    skip,
    keep: options.keep ?? "",
    codeBlocks: options.codeBlocks ?? "",
    linkLists: options.linkLists ?? false,
    layout: options.layout ?? false,
    base: options.relativeLinks ? element.baseURI : "",
    images: [],
  };

  return {
    markdown: blocks(element, context).join("\n\n"),
    images: context.images,
  };
}

/*
 * A question as typed: the browser's own rendering of its line
 * breaks where it has one (innerText), otherwise the text with a
 * line break per <br> and block.
 */
export function plainText(element: Element): string {
  const rendered = (element as HTMLElement).innerText;

  if (typeof rendered === "string") {
    return rendered.trim();
  }

  let text = "";

  const visit = (node: Node) => {
    if (node.nodeType === 3) {
      text += node.textContent ?? "";
    } else if (node.nodeType === 1) {
      const child = node as Element;

      if (child.matches(ALWAYS_SKIP)) {
        return;
      }

      if (child.tagName.toLowerCase() === "br") {
        text += "\n";
        return;
      }

      const block = BLOCK_TAGS.has(child.tagName.toLowerCase()) || child.tagName.toLowerCase() === "p";

      if (block && text && !text.endsWith("\n")) {
        text += "\n";
      }

      child.childNodes.forEach(visit);

      if (block && !text.endsWith("\n")) {
        text += "\n";
      }
    }
  };

  visit(element);

  return text.trim();
}

/* A reply's Markdown split around its pictures */
function partsOf(markdown: string, images: { url: string; alt: string }[]): SiteMessagePart[] {
  const parts: SiteMessagePart[] = [];
  const pattern = new RegExp(`${IMAGE_OPEN}(\\d+)${IMAGE_CLOSE}`, "g");
  let last = 0;

  for (const match of markdown.matchAll(pattern)) {
    const text = markdown.slice(last, match.index).trim();
    const image = images[Number(match[1])];

    if (text) {
      parts.push({ kind: "text", text });
    }

    if (image) {
      const name = new URL(image.url).pathname.split("/").pop() || "image";

      parts.push({ kind: "image", image: { url: image.url, fileName: name } });
    }

    last = match.index + match[0].length;
  }

  const rest = markdown.slice(last).trim();

  if (rest) {
    parts.push({ kind: "text", text: rest });
  }

  return parts;
}

/*
 * The conversation on the page. Messages inside another message
 * (a site nesting its markers) count once, as the outer one.
 */
export function readDomConversation(site: DomSite, root: ParentNode): SiteMessage[] {
  const rules = RULES[site];
  const found = Array.from(root.querySelectorAll(rules.messages));
  const outer = found.filter(
    (element) => !found.some((other) => other !== element && other.contains(element)),
  );
  const roles = outer.map((element) => rules.role(element));

  return outer.flatMap((element, index): SiteMessage[] => {
    const role = roles[index];

    if (!role || (rules.answeredOnly && role === "user" && roles[index + 1] !== "assistant")) {
      return [];
    }

    const content = rules.content(element, role);
    const id =
      element.getAttribute("data-message-id") ?? element.id ?? `${role}-${index}`;

    if (role === "user") {
      const text = plainText(content);

      return text ? [{ id: id || `user-${index}`, role, parts: [{ kind: "text", text }] }] : [];
    }

    const { markdown, images } = elementToMarkdown(content, rules.skip, rules);
    const parts = partsOf(markdown, images);
    const sources = rules.sources?.(element) ?? [];

    return parts.length > 0
      ? [{ id: id || `assistant-${index}`, role, parts, ...(sources.length > 0 ? { sources } : {}) }]
      : [];
  });
}
