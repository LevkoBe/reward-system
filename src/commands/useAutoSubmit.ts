import { useEffect, useRef } from "react";
import { useDataStatus } from "../data/data";
import { useEarnCommands } from "./useEarnCommands";
import { useWorksheet } from "./useWorksheet";

export function useAutoSubmit(memberId: string | undefined): void {
  const status = useDataStatus();
  const worksheet = useWorksheet(memberId ?? "");
  const { submitLastActiveDay } = useEarnCommands();
  const submittedMemberIds = useRef(new Set<string>());

  useEffect(() => {
    if (memberId === undefined || status !== "ready" || submittedMemberIds.current.has(memberId)) return;
    submittedMemberIds.current.add(memberId);
    submitLastActiveDay(memberId, worksheet);
  }, [memberId, status, worksheet, submitLastActiveDay]);
}
