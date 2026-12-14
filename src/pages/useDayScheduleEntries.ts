import { CalendarX, Sun, Sunrise } from "lucide-react";
import type { Entries } from "@levkobe/c7one-dev";
import { usePlanCommands } from "../commands/commands";
import type { Deed } from "../data/data";
import { useI18n } from "../i18n/i18n";

export function useDayScheduleEntries(memberId: string) {
  const { t } = useI18n();
  const { scheduleDay, unscheduleDeed } = usePlanCommands(memberId);
  return (deed: Deed): Entries => [
    { label: t("plan.doToday"), icon: Sun, onSelect: () => scheduleDay(deed, "today") },
    { label: t("plan.doTomorrow"), icon: Sunrise, onSelect: () => scheduleDay(deed, "tomorrow") },
    ...(deed.doOn ? [{ label: t("plan.unschedule"), icon: CalendarX, onSelect: () => unscheduleDeed(deed) }] : []),
  ];
}
