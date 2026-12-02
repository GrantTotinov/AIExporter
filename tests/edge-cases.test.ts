import { describe, expect, it } from "vitest";
import {
  guessLanguage,
  highlightCode,
  languageLabel,
  resolveLanguage,
} from "../src/code-highlight";
import { buildCsv, buildFilename } from "../src/export-builders";
import { isSafeFileName } from "../src/file-names";

/*
 * ---------------------------------------------------------
 * EDGE CASES
 * ---------------------------------------------------------
 *
 * Inputs chats really contain - half-finished code, a string or
 * comment left open, CRLF line ends, tabs, emoji, right-to-left
 * text, megabyte pastes - run through every language the
 * highlighter knows. Whatever it colors, it must give back every
 * character, one token array per line, without throwing or
 * stalling.
 */

// Every language and alias a fence can name (see code-highlight.ts)
const LANGUAGES = [
  "javascript", "ts", "tsx", "python", "java", "kotlin", "csharp", "c", "cpp",
  "go", "rust", "zig", "swift", "php", "ruby", "bash", "powershell", "sql",
  "json", "yaml", "toml", "css", "scss", "lua", "html", "xml", "vue", "diff",
  "dart", "scala", "r", "haskell", "elm", "elixir", "erlang", "julia", "perl",
  "matlab", "ocaml", "fsharp", "f#", "lisp", "clojure", "scheme", "solidity",
  "graphql", "dockerfile", "makefile", "asm", "nasm", "hcl", "terraform", "vb",
  "vba", "objc", "objective-c", "fortran", "pascal", "delphi", "latex", "tex",
  "cuda", "groovy", "glsl",
];

const TRICKY = [
  "",
  "\n",
  "\n\n\n",
  " ",
  "\t\tindented\twith\ttabs",
  "line one\r\nline two\r\n",
  '"unclosed string',
  "'unclosed char",
  "`unclosed template",
  '"""unclosed triple',
  "/* unclosed block comment",
  "(* unclosed ML comment",
  "{- unclosed Haskell comment",
  "#| unclosed Lisp comment",
  "%{ unclosed MATLAB comment",
  "<!-- unclosed html comment",
  "<div class=\"a",
  "\\",
  "x\\",
  "\\\n",
  "a = \"ends with backslash\\",
  "@",
  "@\"",
  "$",
  "${",
  "$(",
  "#",
  "#!",
  "#[",
  "--",
  "%",
  ";",
  "'",
  "0x",
  "1e",
  ".5",
  "1_000_000",
  "😀 emoji = \"🎉\" // 🚀",
  "שלום = \"עולם\" # עברית",
  "مرحبا = 'عالم'",
  "中文变量 = \"中文\" // 注释",
  "\u0000\u0001\u001f",
  "a".repeat(5000),
  "\"".repeat(101),
  "/*".repeat(50) + "*/".repeat(50),
  "<".repeat(200),
  "\\".repeat(301),
  "@".repeat(100),
  "{".repeat(500) + "}".repeat(500),
];

const linesOf = (lines: { text: string }[][]): string =>
  lines.map((line) => line.map((token) => token.text).join("")).join("\n");

describe("highlightCode never loses or garbles code", () => {
  it.each(LANGUAGES)("%s: gives back every character of tricky input", (language) => {
    expect(resolveLanguage(language), `${language} should resolve`).toBeDefined();

    for (const code of TRICKY) {
      const lines = highlightCode(code, language);

      expect(linesOf(lines), JSON.stringify(code.slice(0, 40))).toBe(code);
      expect(lines).toHaveLength(code.split("\n").length);
      expect(lines.flat().every((token) => token.text !== "")).toBe(true);
    }
  });

  it("gives back every character when it has to guess the language", () => {
    for (const code of TRICKY) {
      expect(linesOf(highlightCode(code))).toBe(code);
      expect(linesOf(highlightCode(code, "   "))).toBe(code);
      expect(linesOf(highlightCode(code, "unknown-language"))).toBe(code);
    }
  });

  it("highlights a megabyte paste in every language quickly", () => {
    const chunk = [
      'const x = "string"; // comment',
      "/* block */ fn main() { return 42 }",
      "<div class='a'>text</div> $var @decorator #include",
      "\\section{A} 50\\% % note",
    ].join("\n");
    const code = Array.from({ length: 8_000 }, () => chunk).join("\n");
    const started = Date.now();

    for (const language of ["javascript", "html", "latex", "bash", "python", "asm"]) {
      expect(linesOf(highlightCode(code, language))).toBe(code);
    }

    expect(Date.now() - started).toBeLessThan(15_000);
  });

  it("survives random input in every language", () => {
    // A fixed seed, so a failure can be replayed
    let seed = 12345;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const alphabet = [
      ..."abcXYZ019_ \t\n\r\"'`\\/*#%;:@$-+=<>(){}[]|!?.,~",
      "/*", "*/", "<!--", "-->", '"""', "(*", "*)", "{-", "-}", "#|", "|#",
      "%{", "%}", "\\begin", "${", "$(", "😀", "ש",
    ];

    for (let round = 0; round < 40; round++) {
      const code = Array.from(
        { length: 1 + Math.floor(random() * 120) },
        () => alphabet[Math.floor(random() * alphabet.length)],
      ).join("");

      for (const language of LANGUAGES) {
        expect(linesOf(highlightCode(code, language)), `${language}: ${JSON.stringify(code)}`).toBe(code);
      }

      expect(linesOf(highlightCode(code))).toBe(code);
    }
  });
});

describe("file names from any chat title and pattern", () => {
  // background.ts saves no file under a name isSafeFileName refuses
  it("always makes a name the browser will save", () => {
    let seed = 777;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const pieces = [
      ..."aZ09 _-.,'()[]!@#$%^&+=;{}`<>:\"/\\|?*~\t\n",
      "CON", "con.txt", "LPT1", "..", "...", "😀", "👨‍👩‍👧", "🇧🇬", "‏", "‮",
      "\u0000", "\u0007", "\ud800", "￾", "中文", "עברית", "عربي", "é", "ß",
      "ChatGPT", " - Claude", "{title}", "{site}", "{date}", "{time}", "{TITLE}", "{nope}",
    ];
    const text = (length: number) =>
      Array.from({ length }, () => pieces[Math.floor(random() * pieces.length)]).join("");
    const templates = [
      "", "{title}", "{Title} - {site} {date} {time}", "../../{title}", "CON", "   ",
      "{title}.{date}", "{unknown}", "a/b\\c", ".hidden", "~$tmp", "{title}".repeat(40),
    ];

    for (let round = 0; round < 300; round++) {
      const title = text(Math.floor(random() * (round % 10 === 0 ? 400 : 30)));
      const template = round % 3 === 0 ? text(Math.floor(random() * 20)) : templates[round % templates.length];

      for (const extension of ["pdf", "md", "zip", "docx", "xlsx"] as const) {
        const name = buildFilename(title, "https://claude.ai/chat/1", extension, template);

        expect(isSafeFileName(name), `${JSON.stringify(title)} + ${JSON.stringify(template)} -> ${JSON.stringify(name)}`).toBe(true);
      }
    }
  });
});

describe("CSV cells Excel would run as formulas", () => {
  const cells = (content: string) => buildCsv([{ id: "1", role: "user", order: 0, content }]).split("\r\n")[1];

  it("keeps a formula-looking message as text", () => {
    expect(cells("=SUM(A1:A3) gives 0, why?")).toBe(`user,"'=SUM(A1:A3) gives 0, why?"`);
    expect(cells("@cmd")).toBe("user,'@cmd");
    expect(cells("-2+3+cmd|' /C calc'!A0")).toBe("user,'-2+3+cmd|' /C calc'!A0");
    expect(cells("+1")).toBe("user,'+1");
  });

  it("leaves bullets and ordinary text alone", () => {
    expect(cells("- first point")).toBe("user,- first point");
    expect(cells("+ added")).toBe("user,+ added");
    expect(cells("Hello = world")).toBe("user,Hello = world");
  });
});

describe("language names from odd fence info strings", () => {
  it.each([
    [undefined, undefined],
    ["", undefined],
    ["   ", undefined],
    ["{", undefined],
    ["{}", undefined],
    ["language-", undefined],
    ["language-python", "python"],
    ["Python", "Python"],
    ["c++", "c++"],
    ["C#", "C#"],
    ["{r echo=FALSE}", "r"],
    ['python title="a b.py"', "python"],
    ["js,linenos", "js"],
    ["\tts\t", "ts"],
  ])("%j gives the label %j", (info, label) => {
    expect(languageLabel(info)).toBe(label);
    expect(() => resolveLanguage(info)).not.toThrow();
    expect(() => highlightCode("x = 1", info)).not.toThrow();
  });

  it("doesn't guess a language for prose, logs or numbers", () => {
    for (const text of [
      "Hello, how are you?",
      "Error: something failed at line 3",
      "1. First\n2. Second",
      "Tabla de contenido: importar datos",
      "FROM the start, RUN fast",
      "using the system wisely",
      "import this",
      "",
    ]) {
      expect(() => guessLanguage(text)).not.toThrow();
    }

    expect(guessLanguage("Hello, how are you?")).toBeUndefined();
    expect(guessLanguage("FROM the start, RUN fast")).toBeUndefined();
    expect(guessLanguage("using the system wisely")).toBeUndefined();
  });
});

/*
 * ---------------------------------------------------------
 * MARKDOWN BLOCKS
 * ---------------------------------------------------------
 */
import { fenceUserContent, parseBlocks, parseInline } from "../src/markdown-parse";
import { convertClaudeMessages } from "../src/claude-conversation";
import { parseConversationsJson } from "../src/chat-archive";

const codeOf = (markdown: string) =>
  parseBlocks(markdown).flatMap((block) => (block.type === "code" ? [block.code] : []));

describe("parseBlocks with odd fences", () => {
  it("runs an unclosed fence to the end, without losing a line", () => {
    expect(codeOf("Text\n```python\nx = 1\n\ny = 2")).toEqual(["x = 1\n\ny = 2"]);
    expect(codeOf("~~~\nopen")).toEqual(["open"]);
    expect(codeOf("```")).toEqual([""]);
  });

  it("keeps an empty code block", () => {
    expect(parseBlocks("```zig\n```")).toEqual([{ type: "code", code: "", lang: "zig" }]);
  });

  it("closes a fence only with the same character", () => {
    expect(codeOf("```\n~~~\nstill code\n~~~\n```")).toEqual(["~~~\nstill code\n~~~"]);
    expect(codeOf("~~~~\n```\n~~~\n```\n~~~~")).toEqual(["```\n~~~\n```"]);
  });

  it("reads CRLF line ends like LF", () => {
    expect(parseBlocks("1. a\r\n   ```js\r\n   let x;\r\n   ```\r\n2. b")).toEqual(
      parseBlocks("1. a\n   ```js\n   let x;\n   ```\n2. b"),
    );
  });

  it("finishes on a list or heading line with a lone CR or a Unicode line separator", () => {
    // These once looped forever, until memory ran out
    for (const separator of ["\r", String.fromCharCode(0x2028), String.fromCharCode(0x2029)]) {
      expect(parseBlocks(`- a${separator}b`)).toEqual([
        { type: "list", ordered: false, items: ["a"] },
        { type: "paragraph", text: "b" },
      ]);
      expect(parseBlocks(`1. a${separator}b`)).toEqual([
        { type: "list", ordered: true, items: ["a"] },
        { type: "paragraph", text: "b" },
      ]);
      expect(parseBlocks(`# h${separator}x`)).toEqual([
        { type: "heading", level: 1, text: "h" },
        { type: "paragraph", text: "x" },
      ]);
    }
  });

  it("takes only the fence's own indentation off the code", () => {
    expect(codeOf("  ```\n  a\n    b\nc\n\t\td\n  ```")).toEqual(["a\n  b\nc\nd"]);
  });

  it("parses a megabyte of fences, lists and unclosed openers quickly", () => {
    const piece = "1. step\n   ```js\n   x\n   ```\n2. next\n\n````\n```\n~~~\nText `code` **bold**\n";
    const markdown = piece.repeat(12_000) + "````\n".repeat(3_000);
    const started = Date.now();

    expect(() => parseBlocks(markdown)).not.toThrow();
    expect(() => fenceUserContent(markdown)).not.toThrow();
    expect(Date.now() - started).toBeLessThan(15_000);
  });
});

describe("escaped characters in a line", () => {
  const look = (markdown: string) =>
    parseInline(markdown).map((run) =>
      [run.text, run.bold && "b", run.italic && "i", run.code && "c"].filter(Boolean).join(":"),
    );

  it("shows an escaped star as a star, never as italic", () => {
    expect(look("5 \\* 3 \\* 2").join("")).toBe("5 * 3 * 2");
    expect(look("\\*not italic\\*").join("")).toBe("*not italic*");
    expect(look("a \\\\ b").join("")).toBe("a \\ b");
    expect(look("**bold \\* star**")).toEqual(["bold :b", "*:b", " star:b"]);
  });

  it("keeps real emphasis and code as they were", () => {
    expect(look("*real* and **bold**")).toEqual(["real:i", " and ", "bold:b"]);
    expect(look("`a\\*b`")).toEqual(["a\\*b:c"]);
  });
});

describe("numbered lists", () => {
  const starts = (markdown: string) =>
    parseBlocks(markdown).flatMap((block) =>
      block.type === "list" ? [block.start ?? 1] : [],
    );

  it("keeps the numbers the chat used", () => {
    expect(starts("1. a\n\n2. b\n\n3. c")).toEqual([1, 2, 3]);
    expect(starts("3. a\n4. b")).toEqual([3]);
    expect(starts("0. zero\n1. one")).toEqual([0]);
    expect(starts("2024. was a year")).toEqual([2024]);
  });

  it("doesn't take a long number for a list (Word can't count that high)", () => {
    expect(starts("1730000000000. a timestamp")).toEqual([]);
    expect(starts("123456789. still a list")).toEqual([123456789]);
  });

  it("keeps nested bullets and code under the right items", () => {
    expect(parseBlocks("1. a\n   - x\n   - y\n\n2. b\n   ```\n   code\n   ```\n3. c")).toEqual([
      {
        type: "list",
        ordered: true,
        items: ["a", "x", "y"],
        nesting: [
          { level: 0, ordered: true },
          { level: 1, ordered: false },
          { level: 1, ordered: false },
        ],
      },
      { type: "list", ordered: true, start: 2, items: ["b"] },
      { type: "code", code: "code" },
      { type: "list", ordered: true, start: 3, items: ["c"] },
    ]);
  });
});

describe("text pasted into Claude", () => {
  const human = (attachments: unknown) =>
    convertClaudeMessages([
      { uuid: "u", sender: "human", content: [{ type: "text", text: "Q" }], attachments } as never,
    ])[0].parts;

  it("ignores attachments it can't read", () => {
    for (const attachments of [undefined, null, "x", 5, {}, [null, 5, "x", [], {}]]) {
      expect(() => human(attachments)).not.toThrow();
    }

    expect(human([null, 5, "x"])).toEqual([{ kind: "text", text: "Q" }]);
  });

  it("lists pasted text it has no content for by name", () => {
    for (const extracted_content of [undefined, null, 5, {}, "", "   \n\n  "]) {
      expect(human([{ file_name: "", extracted_content }])).toEqual([
        { kind: "text", text: "[Attachment: pasted text]" },
        { kind: "text", text: "Q" },
      ]);
    }
  });

  it("treats a blank file name as pasted text", () => {
    expect(human([{ file_name: "  ", extracted_content: "x" }])[0]).toEqual({
      kind: "text",
      text: "**Pasted text**\n\n```\nx\n```",
    });
  });

  it("keeps fences inside pasted text from closing its block", () => {
    const pasted = "````md\n```js\nx\n```\n~~~\n````";
    const [part] = human([{ file_name: "", extracted_content: pasted }]);
    const text = part.kind === "text" ? part.text : "";

    expect(codeOf(text)).toEqual([pasted]);
    expect(codeOf(fenceUserContent(text))).toEqual([pasted]);
  });

  it("keeps a megabyte paste whole", () => {
    const pasted = "line of pasted log output 12345\n".repeat(32_000).trimEnd();
    const [part] = human([{ file_name: "", extracted_content: pasted }]);

    expect(part.kind === "text" && codeOf(part.text)).toEqual([pasted]);
  });

  it("does the same on the archive page", () => {
    const archive = (attachments: unknown) =>
      parseConversationsJson(
        JSON.stringify([
          {
            uuid: "c1",
            name: "x",
            chat_messages: [{ uuid: "m", sender: "human", text: "Q", content: [], attachments }],
          },
        ]),
      )[0].messages[0].content;

    for (const attachments of [undefined, null, "x", 5, {}, [null, 5, "x"]]) {
      expect(archive(attachments)).toBe("Q");
    }

    expect(codeOf(archive([{ file_name: "", extracted_content: "```\nx\n```" }]))).toEqual([
      "```\nx\n```",
    ]);
  });
});
