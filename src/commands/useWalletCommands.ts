import { useTable } from "../data/data";
import { useSpendRecords } from "./useSpendRecords";
import { exchange, type CoinExchange } from "./walletCommands";

export function useWalletCommands(memberId: string) {
  const ledger = useTable("ledger");
  const spendRecords = useSpendRecords();
  return {
    exchange: (coinExchange: CoinExchange) =>
      exchange({ ledger }, spendRecords.available(memberId), memberId, coinExchange),
  };
}
