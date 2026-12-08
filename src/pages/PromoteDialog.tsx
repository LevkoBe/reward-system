import type { Deed } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { promotedKinds, type PromotedKind } from "../rules/rules";
import { FormDialog } from "./FormDialog";

interface PromoteDialogProps {
  deed: Deed | undefined;
  onPromote: (deed: Deed, kind: PromotedKind) => void;
  onClose: () => void;
}

export function PromoteDialog({
  deed,
  onPromote,
  onClose,
}: PromoteDialogProps) {
  const { t } = useI18n();
  const kindItems = promotedKinds.map((value) => ({
    value,
    label: t(`choice.kind.${value}`),
  }));
  return (
    <FormDialog
      subject={deed}
      title={t("backlog.promoteTitle", { name: deed?.name ?? "" })}
      items={[
        {
          name: "kind",
          type: "select",
          label: t("backlog.promoteKind"),
          validate: true,
          props: { items: kindItems, defaultValue: promotedKinds[0] },
        },
      ]}
      submit={t("backlog.promote")}
      onSubmit={(promoted, { kind }) =>
        onPromote(promoted, kind as PromotedKind)
      }
      onClose={onClose}
    />
  );
}
