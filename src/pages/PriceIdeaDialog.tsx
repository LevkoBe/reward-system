import type { IdeaPrice } from "../commands/commands";
import { useRows, type Idea } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { categoryItemsOfSide } from "./categoryItems";
import { FormDialog } from "./FormDialog";

interface PriceIdeaDialogProps {
  idea: Idea | undefined;
  onPrice: (idea: Idea, price: IdeaPrice) => void;
  onClose: () => void;
}

export function PriceIdeaDialog({
  idea,
  onPrice,
  onClose,
}: PriceIdeaDialogProps) {
  const { t } = useI18n();
  const categoryItems = categoryItemsOfSide(
    useRows("categories"),
    "spend",
    useCategoryColors(),
  );
  return (
    <FormDialog
      subject={idea}
      title={t("ideas.priceTitle", { name: idea?.name ?? "" })}
      items={[
        {
          name: "cost",
          type: "number",
          label: t("field.rewards.cost"),
          validate: true,
          props: { defaultValue: idea?.proposedPrice, min: 0 },
        },
        {
          name: "categoryId",
          type: "select",
          label: t("field.rewards.categoryId"),
          validate: true,
          props: {
            items: categoryItems,
            defaultValue: categoryItems[0]?.value,
          },
        },
        { name: "oneOff", type: "toggle", label: t("field.rewards.oneOff") },
      ]}
      submit={t("ideas.price")}
      onSubmit={(priced, { cost, categoryId, oneOff }) =>
        onPrice(priced, {
          cost: Number(cost),
          categoryId: String(categoryId),
          oneOff: oneOff === true,
        })
      }
      onClose={onClose}
    />
  );
}
