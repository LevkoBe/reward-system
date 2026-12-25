import type { TreeBranch, TreeLeaf } from "@levkobe/c7one-dev/graph";
import { useMoveToCategory } from "../commands/commands";
import type { Deed, Reward } from "../data/data";
import { categoryIdOf, isManagedBy } from "../derived/derived";
import { useCurrentMember } from "../session/session";
import type { CatalogItemTable } from "./catalogFields";

export function useCatalogMoving(table: CatalogItemTable, rowById: ReadonlyMap<string, Deed | Reward>) {
  const member = useCurrentMember();
  const moveToCategory = useMoveToCategory(table);
  const rowOf = (leaf: TreeLeaf) => rowById.get(leaf.value)!;
  return {
    isMovable: (leaf: TreeLeaf) => member !== undefined && isManagedBy(rowOf(leaf), member),
    onMove: (leaves: TreeLeaf[], branch: TreeBranch) => moveToCategory(leaves.map(rowOf), categoryIdOf(branch)),
  };
}
