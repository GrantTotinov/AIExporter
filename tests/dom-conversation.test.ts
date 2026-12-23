// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { elementToMarkdown, plainText, readDomConversation } from "../src/dom-conversation";

function html(markup: string): HTMLElement {
  const element = document.createElement("div");

  element.innerHTML = markup;

  return element;
}

describe("elementToMarkdown", () => {
  it("writes headings, emphasis, links, lists and quotes", () => {
    const { markdown } = elementToMarkdown(
      html(`
        <h2>Plan</h2>
        <p>Use <strong>bold</strong>, <em>italic</em>, <del>old</del> and <code>x = 1</code>
           - see <a href="https://docs.example/a">the docs</a>.</p>
        <ul><li>One<ul><li>Nested</li></ul></li><li><p>Two</p></li></ul>
        <ol start="3"><li>Three</li><li>Four</li></ol>
        <blockquote><p>Quoted</p></blockquote>
        <hr>
        <p><a href="javascript:alert(1)">no link</a></p>
      `),
    );

    expect(markdown).toBe(
      [
        "## Plan",
        "Use **bold**, *italic*, ~~old~~ and `x = 1` - see [the docs](https://docs.example/a).",
        "- One\n  - Nested\n- Two",
        "3. Three\n4. Four",
        "> Quoted",
        "---",
        "no link",
      ].join("\n\n"),
    );
  });

  it("writes a code block with its language, from a class, an attribute or its label", () => {
    expect(
      elementToMarkdown(html('<pre><code class="language-ts">const a = 1;\n</code></pre>')).markdown,
    ).toBe("```ts\nconst a = 1;\n```");
    expect(
      elementToMarkdown(
        html(`
          <div data-language="elixir">
            <div><span>elixir</span><button>Copy</button></div>
            <pre><code>IO.puts("hi")</code></pre>
          </div>`),
      ).markdown,
    ).toBe('```elixir\nIO.puts("hi")\n```');
    // Le Chat's code block: label and buttons inside an outer <pre>
    expect(
      elementToMarkdown(
        html(
          '<pre><div><div><span>python</span><button>Copy</button></div><pre><code>print(1)</code></pre></div></pre>',
        ),
      ).markdown,
    ).toBe("```python\nprint(1)\n```");
    // A sentence before a code block is kept as text.
    expect(
      elementToMarkdown(html("<div><p>Here it is:</p><pre><code>ls</code></pre></div>")).markdown,
    ).toBe("Here it is:\n\n```\nls\n```");
  });

  it("writes tables: real ones, Le Chat's HTML in an attribute, and ARIA ones", () => {
    expect(
      elementToMarkdown(
        html("<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1|2</td><td><b>3</b></td></tr></tbody></table>"),
      ).markdown,
    ).toBe("| A | B |\n| --- | --- |\n| 1\\|2 | **3** |");

    const rich = document.createElement("div");

    rich.setAttribute("data-rich-table-inner-html", "<table><tr><th>X</th></tr><tr><td>9</td></tr></table>");
    rich.innerHTML = '<div role="table"><div role="columnheader">X</div><div role="cell">9</div></div>';

    expect(elementToMarkdown(rich).markdown).toBe("| X |\n| --- |\n| 9 |");
    expect(
      elementToMarkdown(
        html(
          '<div role="table"><div role="columnheader">K</div><div role="columnheader">V</div><div role="cell">a</div><div role="cell">1</div></div>',
        ),
      ).markdown,
    ).toBe("| K | V |\n| --- | --- |\n| a | 1 |");
  });

  it("writes formulas as their LaTeX", () => {
    const { markdown } = elementToMarkdown(
      html(`
        <p>Euler: <span class="katex"><span class="katex-mathml"><math><semantics><mrow></mrow>
          <annotation encoding="application/x-tex">e^{i\\pi}+1=0</annotation></semantics></math></span>
          <span class="katex-html" aria-hidden="true">e iπ</span></span></p>
        <span class="katex-display"><span class="katex"><span class="katex-mathml"><math><semantics>
          <annotation encoding="application/x-tex">\\int_0^1 x\\,dx</annotation></semantics></math></span></span></span>
      `),
    );

    expect(markdown).toBe("Euler: \\(e^{i\\pi}+1=0\\)\n\n\\[\\int_0^1 x\\,dx\\]");
  });

  it("marks pictures, leaves icons out and unwraps Meta's link redirects", () => {
    const { markdown, images } = elementToMarkdown(
      html(`
        <p><img src="https://cdn.example/chart.png" alt="Chart"> and
          <img src="https://cdn.example/favicon.ico" width="16" height="16">
          <a href="https://l.meta.ai/?u=https%3A%2F%2Fsite.example%2F&h=x">site</a></p>
      `),
    );

    expect(images).toEqual([{ url: "https://cdn.example/chart.png", alt: "Chart" }]);
    expect(markdown).toBe("0 and [site](https://site.example/)");
  });
});

describe("plainText", () => {
  it("keeps a question's line breaks", () => {
    expect(plainText(html("<span>First line</span><br><span>Second</span><div>Third</div>"))).toBe(
      "First line\nSecond\nThird",
    );
  });
});

describe("readDomConversation", () => {
  it("reads Le Chat's messages and only the answer of a reply", () => {
    document.body.innerHTML = `
      <div data-message-author-role="user" data-message-id="u1">
        <div class="select-none"><div class="select-text"><span>How do I cook rice?</span></div></div>
        <button>Edit</button>
      </div>
      <div data-message-author-role="assistant" data-message-id="a1">
        <div aria-label="Worked for 3s">Worked for 3s</div>
        <div data-message-part-type="reasoning"><p>Thinking...</p></div>
        <div data-message-part-type="answer"><p>Rinse it, then <strong>simmer</strong>.</p>
          <p><img src="https://img.example/rice.png" alt="Rice"></p></div>
      </div>`;

    expect(readDomConversation("mistral", document)).toEqual([
      { id: "u1", role: "user", parts: [{ kind: "text", text: "How do I cook rice?" }] },
      {
        id: "a1",
        role: "assistant",
        parts: [
          { kind: "text", text: "Rinse it, then **simmer**." },
          { kind: "image", image: { url: "https://img.example/rice.png", fileName: "rice.png" } },
        ],
      },
    ]);
  });

  it("reads Meta AI's messages, without its citation pills", () => {
    document.body.innerHTML = `
      <div data-message-id="abc_1_user" data-message-type="user">
        <div data-slot="text" class="text-response">Tell me a fact</div>
      </div>
      <div data-message-id="abc_2_assistant" data-testid="assistant-message">
        <div data-testid="thinking-status">Thought for 2s</div>
        <div class="ur-markdown"><p>Honey never spoils.</p></div>
        <span data-testid="citation-pill">1</span>
      </div>`;

    expect(readDomConversation("meta", document)).toEqual([
      { id: "abc_1_user", role: "user", parts: [{ kind: "text", text: "Tell me a fact" }] },
      { id: "abc_2_assistant", role: "assistant", parts: [{ kind: "text", text: "Honey never spoils." }] },
    ]);
  });

  it("finds nothing on a page without messages", () => {
    document.body.innerHTML = "<main><h1>Welcome</h1></main>";

    expect(readDomConversation("mistral", document)).toEqual([]);
  });

  it("reads a Google AI Mode thread: questions, answers, code, follow-ups, source cards", () => {
    // Saved from a real thread (see the fixture's first line)
    document.body.innerHTML = readFileSync("tests/fixtures/google-ai-mode-thread.html", "utf8");

    const messages = readDomConversation("aimode", document);
    const text = (index: number) => (messages[index].parts[0] as { text: string }).text;

    expect(messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
      "user",
      "assistant",
    ]);
    expect([text(0), text(2), text(4)]).toEqual([
      "What is the tallest mountain in Bulgaria? Give a short table with its height and range.",
      "And the second tallest?",
      "Write a tiny Python snippet that prints both heights, and cite sources.",
    ]);
    // No screen-reader words, chips, note under the answer or nested bold
    expect(text(1)).toBe(
      [
        "**Musala** is the tallest mountain peak in Bulgaria—and the entire Balkan Peninsula—at **2,925.42 metres (9,597.8 ft)**.",
        "| Mountain Peak | Height | Range |\n| --- | --- | --- |\n| **Musala** | 2,925.42 m (9,597.8 ft) | Rila Mountains |",
        "Are you looking for **hiking routes** from Borovets, **seasonal conditions**, or **nearby peaks** like Malka Musala to help plan a trip?",
      ].join("\n\n"),
    );
    expect(text(3)).toContain(
      "Would you like details on:\n\n- **Climbing routes** from Vihren Hut\n- The **top 5 or 10 tallest peaks** in Bulgaria\n- **How it compares** in difficulty to Musala",
    );
    expect(text(5)).toContain(
      '```python\npeaks = {\n    "Musala": 2925.42,\n    "Vihren": 2914,\n}\n\nfor peak, height in peaks.items():\n    print(f"{peak}: {height} m")\n```\n\n#### Sources\n\n- **Musala (2,925.42 m):** Verified via the [Wikipedia article for Musala](http://localhost:3000/goto?url=',
    );
    expect(text(5)).not.toMatch(/Use code with caution|AI responses may include mistakes|Wikipedia \+|^-$/m);
    // Google's redirect links, made whole: they lead on to the page
    expect(messages[3].sources).toHaveLength(6);
    expect(messages[3].sources?.[1]).toEqual({
      title: "Hiking Vihren Peak",
      url: expect.stringMatching(/^http:\/\/localhost:3000\/goto\?url=CAES/),
    });
    expect(messages[0].sources).toBeUndefined();
  });

  it("takes only AI Mode questions an answer follows, and no heading inside an answer", () => {
    document.body.innerHTML = `
      <h2>Filters and topics</h2>
      <div data-scope-id="turn">
        <div role="heading" aria-level="2"><span>Sr-only You said:</span><span jsname="y5v2y">Plan a trip</span></div>
        <div data-subtree="aimc">
          <h3 data-ignore-copy="">AI Mode reply for Plan a trip</h3>
          <div data-container-id="main-col">
            <div role="heading" aria-level="2">Day one</div>
            <div>Walk the old town.</div>
          </div>
        </div>
      </div>
      <div role="heading" aria-level="2"><span jsname="y5v2y">Still thinking...</span></div>`;

    expect(readDomConversation("aimode", document)).toEqual([
      { id: "user-1", role: "user", parts: [{ kind: "text", text: "Plan a trip" }] },
      {
        id: "assistant-2",
        role: "assistant",
        parts: [{ kind: "text", text: "## Day one\n\nWalk the old town." }],
      },
    ]);
  });

  it("keeps an AI Mode sentence whole, without the names it hides", () => {
    // As on the live page: pieces of a sentence in <div>s shown inline
    document.body.innerHTML = `
      <div role="heading" aria-level="2"><span jsname="y5v2y">Highest peaks?</span></div>
      <div data-container-id="main-col"><div>
        <div>The highest are <div style="display: contents"><a href="/goto?url=CAES1">Musala</a><div style="display: none">Musala</div></div>,
          <div style="display: inline-block"><strong>Vihren</strong></div> and Kutelo.</div>
      </div></div>`;

    expect(readDomConversation("aimode", document)[1].parts).toEqual([
      {
        kind: "text",
        text: "The highest are [Musala](http://localhost:3000/goto?url=CAES1), **Vihren** and Kutelo.",
      },
    ]);
  });

  it("keeps AI Mode's formulas as LaTeX, the names it links and its suggestions on lines of their own", () => {
    // As on the live page: each formula is a picture over hidden MathML, all marked "block"
    const formula = (tex: string, text: string, display: string) => `
      <span><div data-xpm-copy-root data-xpm-math-type="block" style="display: ${display}">
        <img aria-hidden="true" data-xpm-latex="${tex}" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
        <div><math>${text}<annotation encoding="text/plain">${text}</annotation></math></div>
        <svg aria-hidden="true"><text>${text}</text></svg>
      </div>\u2060</span>`;

    document.body.innerHTML = `
      <div role="heading" aria-level="2"><span jsname="y5v2y">Solve x^2 - 5x + 6 = 0</span></div>
      <div data-container-id="main-col"><div>
        <div>The roots are ${formula("2", "2", "inline-block")} and ${formula("3", "3", "inline-block")}.</div>
        <div><span style="display: block">${formula("x=\\frac{-b\\pm \\sqrt{b^{2}-4ac}}{2a}", "x=−b±b2−4ac2a", "inline-flex")}</span></div>
        <div>Would you like to see:<span style="display: block">Practice problems?</span><span style="display: flex">The discriminant?</span></div>
        <div>Solve <span data-xpm-copy-root data-xpm-math-type="inline" data-xpm-latex="x^2 - 5x + 6 = 0">
          <div style="display: inline-block"><img aria-hidden="true" data-xpm-latex="x^2 "></div>
          <div style="display: inline-block"><img aria-hidden="true" data-xpm-latex="\\hphantom{}- 5x + 6 = 0"></div>
        </span> near <strong><u><span role="button" tabindex="0">Melbourne</span></u></strong>.
          <div role="button" tabindex="0" aria-label="Chart options">Options</div></div>
        <div><strong><mark><strong>Musala</strong> is the easiest</mark></strong>, and
          <span><span>Church of the Nativity</span></span><strong>:</strong> domed.</div>
      </div></div>`;

    expect(readDomConversation("aimode", document)[1].parts).toEqual([
      {
        kind: "text",
        text: [
          "The roots are \\(2\\) and \\(3\\).",
          "\\[x=\\frac{-b\\pm \\sqrt{b^{2}-4ac}}{2a}\\]",
          "Would you like to see:",
          "Practice problems?",
          "The discriminant?",
          "Solve \\(x^2 - 5x + 6 = 0\\) near **Melbourne**.",
          "**Musala is the easiest**, and Church of the Nativity: domed.",
        ].join("\n\n"),
      },
    ]);
  });

  it("reads a Gemini Enterprise session without the answer's buttons", () => {
    document.body.innerHTML = `
      <app-chat-turns-user><div class="msg-text">Summarize the memo</div></app-chat-turns-user>
      <app-chat-turns-agent>
        <div class="agent-response">
          <div class="msg-text"><ai-element-markdown><p>The memo asks for <strong>three</strong> things.</p></ai-element-markdown></div>
          <app-chat-turns-response-footer><span>Copy</span></app-chat-turns-response-footer>
        </div>
      </app-chat-turns-agent>`;

    expect(readDomConversation("geminienterprise", document)).toEqual([
      { id: "user-0", role: "user", parts: [{ kind: "text", text: "Summarize the memo" }] },
      {
        id: "assistant-1",
        role: "assistant",
        parts: [{ kind: "text", text: "The memo asks for **three** things." }],
      },
    ]);
  });
});

describe("web components", () => {
  it("reads what an open shadow root shows, and what is put into its slot", () => {
    const element = html("<p>Before</p><x-card><em>slotted</em></x-card>");
    const card = element.querySelector("x-card") as HTMLElement;

    card.attachShadow({ mode: "open" }).innerHTML = "<p>Shadow <slot></slot> text</p>";

    expect(elementToMarkdown(element).markdown).toBe("Before\n\nShadow *slotted* text");
  });
});
