import { useReadEveryTable, useTable, type Deed, type Reward } from "../data/data";
import { removeReward } from "./catalogCommands";

export function useCatalogItemRemoval(table: "deeds" | "rewards") {
  const readEveryTable = useReadEveryTable();
  const deeds = useTable("deeds");
  const rewards = useTable("rewards");
  return (item: Deed | Reward) => {
    if (table === "rewards") removeReward(rewards, item as Reward, readEveryTable().orders);
    else deeds.remove(item.id);
  };
}
