import { useMemo } from "react";
import { dayWorkOf, expectedPayOf } from "../derived/derived";
import { useEarnCommands } from "./useEarnCommands";
import { useEarnRecords } from "./useEarnRecords";
import { useWorksheet } from "./useWorksheet";

export function useDaySubmission(memberId: string) {
  const records = useEarnRecords();
  const worksheet = useWorksheet(memberId);
  const { submit } = useEarnCommands();
  const todaysWork = useMemo(
    () => dayWorkOf(worksheet, { memberId, records, now: new Date() }),
    [worksheet, memberId, records],
  );
  return {
    expectedPay: expectedPayOf(todaysWork),
    canSubmit: records.hasWorkToSubmit(memberId, todaysWork),
    submitToday: () => submit(memberId, todaysWork),
  };
}
