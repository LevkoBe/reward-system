import type { Deed } from "../data/data";
import { useStoreAssignment } from "./useStoreAssignment";

export function useStoreCommands(memberId: string) {
  const assignTo = useStoreAssignment();
  return {
    addFromStore: (storeDeed: Deed) => assignTo(memberId, storeDeed),
  };
}
