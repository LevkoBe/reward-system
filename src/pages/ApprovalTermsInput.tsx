import type { ReactNode } from "react";
import { Box, Input, Select } from "@levkobe/c7one-dev";
import type { ApprovalTermsByTable } from "../commands/commands";
import { deedCoinOf, deedPriceOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind, DeedCoin, OwnedItemTable, Price } from "../rules/rules";
import { useCoins } from "./useCoins";

interface TermsInputProps<Terms> {
  terms: Terms;
  onTermsChange: (terms: Terms) => void;
}

function CountInput({ label, count, onCountChange }: { label: string; count: number; onCountChange: (count: number) => void }) {
  return (
    <Input
      type="number"
      min={0}
      width={20}
      aria-label={label}
      value={count}
      onChange={(event) => onCountChange(Number(event.target.value))}
    />
  );
}

function CountedPriceInput({ terms: price, onTermsChange }: TermsInputProps<Price>) {
  const { t } = useI18n();
  const { coinItems } = useCoins();
  return (
    <Box flow="row" className="inline-flex c7-align gap-2">
      <CountInput label={t("inbox.price")} count={price.count} onCountChange={(count) => onTermsChange({ ...price, count })} />
      <Select
        aria-label={t("field.deeds.coin")}
        items={coinItems}
        value={price.coin}
        onSelect={(coin) => onTermsChange({ ...price, coin: coin as CoinKind })}
      />
    </Box>
  );
}

function DeedPriceInput({ terms: price, onTermsChange }: TermsInputProps<Price>) {
  const { t } = useI18n();
  const { deedCoinItems } = useCoins();
  return (
    <Select
      aria-label={t("field.deeds.coin")}
      items={deedCoinItems}
      value={deedCoinOf(price)}
      onSelect={(coin) => onTermsChange(deedPriceOf({ coin: coin as DeedCoin }))}
    />
  );
}

function BonusRateInput({ terms: bonusRate, onTermsChange }: TermsInputProps<number>) {
  const { t } = useI18n();
  return <CountInput label={t("field.achievements.bonusRate")} count={bonusRate} onCountChange={onTermsChange} />;
}

type TermsInputOf<Table extends OwnedItemTable> = (props: TermsInputProps<ApprovalTermsByTable[Table]>) => ReactNode;

const termsInputByTable: { [Table in OwnedItemTable]: TermsInputOf<Table> } = {
  deeds: DeedPriceInput,
  rewards: CountedPriceInput,
  achievements: BonusRateInput,
};

export function ApprovalTermsInput<Table extends OwnedItemTable>({
  table,
  ...inputProps
}: TermsInputProps<ApprovalTermsByTable[Table]> & { table: Table }) {
  const TermsInput: TermsInputOf<Table> = termsInputByTable[table];
  return <TermsInput {...inputProps} />;
}
