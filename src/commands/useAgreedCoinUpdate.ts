import { useRows, useTable, type Deed } from "../data/data";

export function useAgreedCoinUpdate() {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  return (fundedDeed: Deed) => {
    const storedDeed = deedRows.find((deed) => deed.id === fundedDeed.id);
    if (storedDeed && storedDeed.coin !== fundedDeed.coin) deeds.update(fundedDeed.id, { coin: fundedDeed.coin });
  };
}
