import { changeDeedTerms } from "../commands/commands";
import { useTable, type Deed } from "../data/data";
import { useI18n } from "../i18n/i18n";
import type { DeedCoin, RequestedPayer } from "../rules/rules";
import { FormDialog } from "./FormDialog";
import { useCoins } from "./useCoins";

const publishedPayers = ["bank", "owner"] as const satisfies readonly RequestedPayer[];

interface PublishDeedDialogProps {
  deed: Deed | undefined;
  onClose: () => void;
}

export function PublishDeedDialog({ deed, onClose }: PublishDeedDialogProps) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  const { deedCoinItems } = useCoins();
  const payerItems = publishedPayers.map((payer) => ({ value: payer, label: t(`choice.requestedPayer.${payer}`) }));
  return (
    <FormDialog
      subject={deed}
      title={t("publish.title", { name: deed?.name ?? "" })}
      description={t("publish.hint")}
      items={[
        { name: "coin", type: "select", label: t("field.deeds.coin"), validate: true, props: { items: deedCoinItems, defaultValue: deed?.coin } },
        {
          name: "requestedPayer",
          type: "select",
          label: t("field.deeds.requestedPayer"),
          validate: true,
          props: { items: payerItems, defaultValue: publishedPayers[0] },
        },
      ]}
      submit={t("publish.submit")}
      onSubmit={(publishedDeed, { coin, requestedPayer }) =>
        changeDeedTerms(deeds, publishedDeed, { coin: coin as DeedCoin, requestedPayer: requestedPayer as RequestedPayer })
      }
      onClose={onClose}
    />
  );
}
