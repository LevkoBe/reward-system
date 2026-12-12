import { Box } from "@levkobe/c7one-dev";
import type { TreeAmountProps } from "@levkobe/c7one-dev/graph";
import { Purse } from "../derived/derived";
import { CoinBadge } from "./CoinBadge";
import { useCoins } from "./useCoins";

function signOf({ kind, amount }: TreeAmountProps): string {
  if (amount < 0) return "−";
  return kind === "pending" ? "+" : "";
}

export function TreeCoinAmount(props: TreeAmountProps) {
  const coins = useCoins();
  const purse = Purse.worth(Math.abs(props.amount));
  const prices = purse.prices();
  if (prices.length === 0) return "0";
  const shownPrices = props.place === "rim" ? prices.slice(0, 1) : prices;
  const purseText = coins.purse(purse);
  return (
    <Box as="span" flow="row" className="inline-flex c7-align gap-1">
      {signOf(props)}
      {shownPrices.map((price) => (
        <CoinBadge key={price.coin} price={price} title={purseText} />
      ))}
      {shownPrices.length < prices.length && "…"}
    </Box>
  );
}
