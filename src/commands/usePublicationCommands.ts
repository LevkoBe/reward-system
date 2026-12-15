import { useTable } from "../data/data";
import type { OwnedItemTable } from "../rules/rules";
import {
  approvePublication,
  declinePublication,
  publish,
  unpublish,
  type ApprovalTermsByTable,
  type ItemRow,
} from "./publicationCommands";
import { now } from "./writers";
import { usePublications } from "./usePublications";

function useItemWriter(itemTable: OwnedItemTable) {
  const writerByTable = {
    deeds: useTable("deeds"),
    rewards: useTable("rewards"),
    achievements: useTable("achievements"),
  };
  return writerByTable[itemTable];
}

export function usePublicationCommands<Table extends OwnedItemTable>(itemTable: Table) {
  const items = useItemWriter(itemTable);
  const tables = { items, publications: useTable("publications") };
  const publications = usePublications();
  return {
    publish: (item: ItemRow) => publish(items, itemTable, item),
    unpublish: (item: ItemRow) => unpublish(items, item),
    approve: (item: ItemRow, terms: ApprovalTermsByTable[Table]) =>
      approvePublication(tables, itemTable, item, terms, now(), publications.publicIdOf(item)),
    decline: (item: ItemRow) => declinePublication(tables, itemTable, item),
  };
}
