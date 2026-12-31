import { describe, expect, it } from "vitest";
import { seedLocales } from "../../i18n/i18n";
import { appUpdatesIn } from "../updates";

describe("app updates", () => {
  it.each(seedLocales)("have a text and a valid date in %s", (locale) => {
    for (const { at, text } of appUpdatesIn(locale)) {
      expect(text.trim()).not.toBe("");
      expect(Number.isNaN(Date.parse(at))).toBe(false);
    }
  });

  it("have unique ids, since a seen id never shows again", () => {
    const ids = appUpdatesIn("en").map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
