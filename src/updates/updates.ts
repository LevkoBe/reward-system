import type { SeedLocale } from "../i18n/i18n";
import updatesFile from "./updates.json";

export interface AppUpdate {
  id: string;
  at: string;
  text: string;
}

export function appUpdatesIn(locale: SeedLocale): AppUpdate[] {
  return updatesFile.map(({ id, at, text }) => ({ id, at, text: text[locale] }));
}
