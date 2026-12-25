import type { TitleByCollection } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

export function useLookTitles(): TitleByCollection {
  const { t } = useI18n();
  return { look: t("settings.look") };
}
