import { Flame } from "lucide-react";
import { useI18n } from "../i18n/i18n";
import { CountMark } from "./CountMark";
import { IconRimBadge } from "./IconRimBadge";

export function StreakMark({ streak }: { streak: number }) {
  const { tn } = useI18n();
  if (streak <= 0) return null;
  return <CountMark icon={Flame} label={tn("earn.streak", streak)} count={streak} className="text-warning" />;
}

function StreakRimMarker({ streak }: { streak: number }) {
  const { tn } = useI18n();
  return <IconRimBadge icon={Flame} label={tn("earn.streak", streak)} variant="warning" count={streak} />;
}

export function streakRimMarkers(streak: number) {
  return streak > 0 ? [<StreakRimMarker key="streak" streak={streak} />] : [];
}
