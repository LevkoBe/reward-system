import { useMemo } from "react";
import { Agenda, EmptyMessage, type StepDelta } from "@levkobe/c7one-dev";
import { useEarnCommands } from "../commands/commands";
import {
  claimTimeOn,
  scheduledVisits,
  type ScheduledVisit,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useMemberEarnings } from "./useMemberEarnings";

export function ScheduledTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { records, visible } = useMemberEarnings(memberId);
  const { claim } = useEarnCommands();
  const visits = useMemo(
    () =>
      scheduledVisits(
        visible.open,
        records.claimsInState("approved", memberId),
        new Date(),
      ),
    [visible.open, records, memberId],
  );
  const claimVisit = (visit: ScheduledVisit, delta: StepDelta) =>
    claim(memberId, visit.deed, delta, claimTimeOn(visit.date, new Date()));

  if (visits.length === 0)
    return <EmptyMessage message={t("scheduled.empty")} className="p-6" />;
  return (
    <Agenda
      items={visits}
      onStep={claimVisit}
      width="fill"
      height="fill"
      className="px-6"
    />
  );
}
