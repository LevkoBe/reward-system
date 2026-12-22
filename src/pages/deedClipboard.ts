import { useCallback, useMemo } from "react";
import type { TreeBranch, TreeLeaf } from "@levkobe/c7one-dev/graph";
import { todoListMarkdownOf } from "@levkobe/c7one-dev/todo-list";
import { usePasteDeeds, type NewDeedTarget } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { categoryIdOf, deedTodoSectionsOf, noDeedProgress, standingPeriodStartOf, type DeedProgress } from "../derived/derived";
import type { useMemberEarnings } from "./useMemberEarnings";

type MemberEarnings = Pick<ReturnType<typeof useMemberEarnings>, "records" | "standingOfDeed" | "standingContext">;

export function useDeedProgress(memberId: string, { records, standingOfDeed, standingContext }: MemberEarnings): DeedProgress {
  return useMemo(
    () => ({
      isDoneOf: (deed) => standingOfDeed(deed) === "finished",
      tickedStepsOf: (deed) => records.tickedStepsSince(memberId, deed, standingPeriodStartOf(deed, standingContext.now)),
    }),
    [records, memberId, standingOfDeed, standingContext],
  );
}

export function useDeedTodoCopy(progress: DeedProgress = noDeedProgress) {
  const categories = useRows("categories");
  return useCallback(
    (deeds: readonly Deed[]) => todoListMarkdownOf(deedTodoSectionsOf(deeds, categories, progress)),
    [categories, progress],
  );
}

export function useDeedTreeClipboard(
  deedById: ReadonlyMap<string, Deed>,
  ownership: NewDeedTarget["ownership"] | undefined,
  progress?: DeedProgress,
) {
  const copyDeeds = useDeedTodoCopy(progress);
  const pasteDeeds = usePasteDeeds();
  return {
    onCopy: (leaves: TreeLeaf[]) => copyDeeds(leaves.map((leaf) => deedById.get(leaf.value)!)),
    onPaste: ownership && ((branch: TreeBranch, text: string) => pasteDeeds(text, { categoryId: categoryIdOf(branch), column: "one-time", ownership })),
  };
}
