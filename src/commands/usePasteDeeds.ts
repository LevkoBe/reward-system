import { useCallback } from "react";
import { todoListOf } from "@levkobe/c7one-dev/todo-list";
import { useRows, useTable } from "../data/data";
import { pasteDeeds } from "./pasteCommands";
import type { NewDeedTarget } from "./planCommands";

export function usePasteDeeds() {
  const categoryRows = useRows("categories");
  const deedRows = useRows("deeds");
  const categories = useTable("categories");
  const deeds = useTable("deeds");
  return useCallback(
    (text: string, target: NewDeedTarget) => {
      pasteDeeds({ categories, deeds }, { categories: categoryRows, deeds: deedRows }, todoListOf(text), target);
    },
    [categories, deeds, categoryRows, deedRows],
  );
}
