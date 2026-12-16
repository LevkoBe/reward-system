import type { CoinKind } from "../rules/rules";

export function coinColor(coin: CoinKind): string {
  return `var(--color-coin-${coin})`;
}
