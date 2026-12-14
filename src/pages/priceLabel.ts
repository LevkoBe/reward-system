import type { Price } from "../rules/rules";
import { useCoins } from "./useCoins";

export function usePriceLabel(price: Price): string | undefined {
  const coins = useCoins();
  return price.count > 0 ? coins.price(price) : undefined;
}
