import type { ReactNode } from "react";
import { Box, Button, Collection, Item, Surface } from "@levkobe/c7one-dev";
import { useOfferCommands, useOfferRecords } from "../commands/commands";
import type { Offer } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useOfferText } from "./useOfferText";

function OfferList({
  title,
  offers,
  renderOffer,
}: {
  title: string;
  offers: Offer[];
  renderOffer: (offer: Offer) => ReactNode;
}) {
  if (offers.length === 0) return null;
  return (
    <Surface elevated width="fill<40rem" title={title}>
      <Collection
        items={offers}
        keyExtractor={(offer) => offer.id}
        renderItem={renderOffer}
      />
    </Surface>
  );
}

export function PendingOffers({
  memberId,
  isJudge,
}: {
  memberId: string;
  isJudge: boolean;
}) {
  const { t } = useI18n();
  const records = useOfferRecords();
  const { answerOffer, repay, nameWinner } = useOfferCommands();
  const text = useOfferText();
  const actionButton = (
    label: string,
    onClick: () => void,
    variant?: "ghost",
  ) => (
    <Button size="sm" variant={variant} onClick={onClick}>
      {label}
    </Button>
  );

  return (
    <Box flow="column" width="fill" className="gap-4">
      <OfferList
        title={t("offers.toYou")}
        offers={records.openOffersTo(memberId)}
        renderOffer={(offer) => (
          <Item
            width="fill"
            description={text.details(offer)}
            trailing={
              <Box flow="row" className="gap-2">
                {actionButton(t("offers.accept"), () =>
                  answerOffer(offer, "accepted"),
                )}
                {actionButton(
                  t("offers.decline"),
                  () => answerOffer(offer, "declined"),
                  "ghost",
                )}
              </Box>
            }
          >
            {text.incoming(offer)}
          </Item>
        )}
      />
      <OfferList
        title={t("offers.loansToRepay")}
        offers={records.openLoansOwedBy(memberId)}
        renderOffer={(loan) => (
          <Item
            width="fill"
            description={text.details(loan)}
            trailing={
              records.isRepaymentSent(loan)
                ? t("offers.repaymentSent")
                : actionButton(t("offers.repay"), () => repay(loan))
            }
          >
            {text.loan(loan)}
          </Item>
        )}
      />
      <OfferList
        title={t("offers.fromYou")}
        offers={records.openOffersFrom(memberId)}
        renderOffer={(offer) => (
          <Item width="fill" description={text.details(offer)}>
            {text.outgoing(offer)}
          </Item>
        )}
      />
      {isJudge && (
        <OfferList
          title={t("offers.betsToJudge")}
          offers={records.betsAwaitingWinner()}
          renderOffer={(bet) => (
            <Item
              width="fill"
              description={bet.note}
              trailing={
                <Box flow="row" className="gap-2">
                  {[bet.fromId, bet.toId].map((winnerId) => (
                    <Button
                      key={winnerId}
                      size="sm"
                      onClick={() => nameWinner(bet, winnerId)}
                    >
                      {t("offers.won", { name: text.nameOf(winnerId) })}
                    </Button>
                  ))}
                </Box>
              }
            >
              {text.bet(bet)}
            </Item>
          )}
        />
      )}
    </Box>
  );
}
