import { Collection, Item, Surface } from "@levkobe/c7one-dev";
import { useOfferRecords } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { useOfferText } from "./useOfferText";

export function OverdueLoans({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const text = useOfferText();
  const overdueLoans = useOfferRecords().overdueLoansOwedBy(
    memberId,
    new Date(),
  );
  if (overdueLoans.length === 0) return null;
  return (
    <Surface
      elevated
      tone="error"
      width="fill<40rem"
      title={t("profile.overdueLoans")}
    >
      <Collection
        items={overdueLoans}
        keyExtractor={(loan) => loan.id}
        renderItem={(loan) => (
          <Item width="fill" description={text.details(loan)}>
            {text.loan(loan)}
          </Item>
        )}
      />
    </Surface>
  );
}
