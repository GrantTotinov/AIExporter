import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { RELEASE_DATES, RELEASE_NOTES } from "../src/release-notes";
import { SUPPORTED_LOCALES } from "../src/i18n";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as {
  version: string;
};

describe("release notes", () => {
  it("has What's new for the version being released, in every language", () => {
    const notes = RELEASE_NOTES[version];

    expect(notes, `add ${version} to src/release-notes.ts`).toBeDefined();

    for (const { code } of SUPPORTED_LOCALES) {
      expect(notes[code]?.length, code).toBe(notes.en.length);

      for (const [heading, text] of notes[code]) {
        expect(heading.trim(), code).not.toBe("");
        expect(text.trim(), code).not.toBe("");
      }
    }
  });

  it("has every version's notes in every language, each change new or fixed alike", () => {
    for (const [version, notes] of Object.entries(RELEASE_NOTES)) {
      const kinds = notes.en.map(([, , kind]) => kind ?? "new");

      for (const { code } of SUPPORTED_LOCALES) {
        expect(notes[code]?.map(([, , kind]) => kind ?? "new"), `${version} ${code}`).toEqual(kinds);

        for (const [heading, text] of notes[code]) {
          expect(heading.trim(), `${version} ${code}`).not.toBe("");
          expect(text.trim(), `${version} ${code}`).not.toBe("");
        }
      }
    }
  });

  it("dates every version, newest first, back to the first one", () => {
    const versions = Object.keys(RELEASE_NOTES);
    const newestFirst = [...versions].sort((a, b) => {
      const [x, y] = [a, b].map((v) => v.split(".").map(Number));

      return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
    });
    const days = versions.map((v) => RELEASE_DATES[v]);

    expect(Object.keys(RELEASE_DATES)).toEqual(versions);
    expect(versions).toEqual(newestFirst);
    expect(versions.at(-1)).toBe("0.1.0");

    for (const day of days) {
      expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(days).toEqual([...days].sort().reverse());
  });
});
