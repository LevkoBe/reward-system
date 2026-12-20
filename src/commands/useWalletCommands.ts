import { useRows, useTable, type Exchange } from "../data/data";
import type { CoinExchange } from "../derived/derived";
import { defaultExchangeFee } from "../rules/rules";
import { useSpendRecords } from "./useSpendRecords";
import { requestExchange } from "./walletCommands";

export function useWalletCommands(memberId: string) {
  const exchanges = useTable("exchanges");
  const [settings] = useRows("settings");
  const spendRecords = useSpendRecords();
  return {
    fee: settings?.exchangeFee ?? defaultExchangeFee,
    pendingExchanges: spendRecords.exchangeRecords.pending(memberId),
    requestExchange: (coinExchange: CoinExchange) =>
      requestExchange({ exchanges }, spendRecords.available(memberId), memberId, coinExchange),
    cancelExchange: (exchange: Exchange) => exchanges.remove(exchange.id),
  };
}
