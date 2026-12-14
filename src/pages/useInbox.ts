import { createContext, useContext, useMemo } from "react";
import { useEarnRecords, useFundedDeeds, usePublications, useSpendRecords } from "../commands/commands";
import { useRows, type Member } from "../data/data";
import { inboxOf, type Purse } from "../derived/derived";

export interface InboxRowContext {
  member: Member;
  available: Purse;
}

export type Inbox = ReturnType<typeof useInbox>;

export const InboxContext = createContext<Inbox | null>(null);

export function useSharedInbox(): Inbox {
  const inbox = useContext(InboxContext);
  if (!inbox) throw new Error("The inbox is read inside <InboxContext.Provider>.");
  return inbox;
}

export function useInbox(member: Member) {
  const deeds = useFundedDeeds();
  const rewards = useRows("rewards");
  const achievements = useRows("achievements");
  const publications = usePublications();
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  return useMemo(
    () => ({
      entries: inboxOf({ itemsByTable: { deeds, rewards, achievements }, publications, earnRecords, spendRecords }, member),
      context: { member, available: spendRecords.available(member.id) } satisfies InboxRowContext,
    }),
    [deeds, rewards, achievements, publications, earnRecords, spendRecords, member],
  );
}
