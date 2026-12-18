import { useMemo } from "react";
import { deedsAtStake, stakeOf } from "../derived/derived";
import { useEarnCommands } from "./useEarnCommands";
import { useEarnRecords } from "./useEarnRecords";
import { useWorksheet } from "./useWorksheet";

export function useDaySubmission(memberId: string) {
  const records = useEarnRecords();
  const worksheet = useWorksheet(memberId);
  const { submit } = useEarnCommands();
  const deedsAtStakeToday = useMemo(
    () => deedsAtStake(worksheet, { memberId, records, now: new Date() }),
    [worksheet, memberId, records],
  );
  return {
    stake: stakeOf(deedsAtStakeToday),
    canSubmit: records.hasWorkToSubmit(memberId, deedsAtStakeToday),
    submitToday: () => submit(memberId, deedsAtStakeToday),
  };
}
