import { useMemo } from "react";
import { useRows } from "../data/data";
import { noticesOf, type Notice } from "../derived/derived";
import { seedLocaleOf, useI18n } from "../i18n/i18n";
import { appUpdatesIn } from "../updates/updates";

export function useNotices(): Notice[] {
  const { locale } = useI18n();
  const announcements = useRows("announcements");
  return useMemo(() => noticesOf(announcements, appUpdatesIn(seedLocaleOf(locale))), [announcements, locale]);
}
