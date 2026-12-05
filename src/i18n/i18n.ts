import { createI18n, type Locale } from "@levkobe/c7one-dev";
import { en } from "./en";
import { uk } from "./uk";

const dictionaryByLocale = { en, uk, de: en };

export const seedLocales = ["en", "uk"] as const;
export type SeedLocale = (typeof seedLocales)[number];

export const { translators, useI18n } = createI18n(dictionaryByLocale);

export function dictionaryOf(locale: Locale): Readonly<Record<string, string>> {
  return dictionaryByLocale[locale];
}
