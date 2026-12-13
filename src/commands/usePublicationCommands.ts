import { useTable } from "../data/data";
import type { OwnedItemTable, Price } from "../rules/rules";
import {
  approvePublication,
  declinePublication,
  publish,
  unpublish,
  type ItemRow,
} from "./publicationCommands";

function useItemWriter(itemTable: OwnedItemTable) {
  const writerByTable = {
    deeds: useTable("deeds"),
    rewards: useTable("rewards"),
    achievements: useTable("achievements"),
  };
  return writerByTable[itemTable];
}

export function usePublicationCommands(itemTable: OwnedItemTable) {
  const items = useItemWriter(itemTable);
  const tables = { items, publications: useTable("publications") };
  return {
    publish: (item: ItemRow) => publish(items, itemTable, item),
    unpublish: (item: ItemRow) => unpublish(items, item),
    approve: (item: ItemRow, price: Price) =>
      approvePublication(tables, itemTable, item, price),
    decline: (item: ItemRow) => declinePublication(tables, itemTable, item),
  };
}
