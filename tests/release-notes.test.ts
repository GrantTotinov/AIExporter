import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { RELEASE_NOTES } from "../src/release-notes";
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
});
