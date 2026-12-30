import { Flame } from "lucide-react";
import { useI18n } from "../i18n/i18n";
import { IconBadge } from "./IconBadge";
import { IconRimBadge } from "./IconRimBadge";

export function StreakBadge({ streak }: { streak: number }) {
  const { t } = useI18n();
  return <IconBadge icon={Flame} label={t("earn.streak", { count: streak })} variant="warning" count={streak} />;
}

function StreakRimMarker({ streak }: { streak: number }) {
  const { t } = useI18n();
  return <IconRimBadge icon={Flame} label={t("earn.streak", { count: streak })} variant="warning" count={streak} />;
}

export function streakRimMarkers(streak: number) {
  return streak > 0 ? [<StreakRimMarker key="streak" streak={streak} />] : [];
}
