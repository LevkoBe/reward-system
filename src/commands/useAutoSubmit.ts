import { useEffect, useRef } from "react";
import { dayKeyOf, useNow } from "@levkobe/c7one-dev";
import { useDataStatus } from "../data/data";
import { tickMs } from "../rules/rules";
import { useEarnCommands } from "./useEarnCommands";
import { useWorksheet } from "./useWorksheet";

export function useAutoSubmit(memberId: string | undefined): void {
  const status = useDataStatus();
  const today = dayKeyOf(useNow(tickMs));
  const worksheet = useWorksheet(memberId ?? "");
  const { submitLastActiveDay } = useEarnCommands();
  const checkedDayByMemberId = useRef(new Map<string, string>());

  useEffect(() => {
    if (memberId === undefined || status !== "ready" || checkedDayByMemberId.current.get(memberId) === today) return;
    checkedDayByMemberId.current.set(memberId, today);
    submitLastActiveDay(memberId, worksheet);
  }, [memberId, status, today, worksheet, submitLastActiveDay]);
}
