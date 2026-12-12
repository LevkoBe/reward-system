import { useState } from "react";
import { Box, SlideTabs } from "@levkobe/c7one-dev";
import type { Reward } from "../data/data";
import { isEditableBy } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { anyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { useCategoryEditor } from "./CategoryEditorDialog";
import { CreateButton } from "./CreateButton";
import { CategorySelect } from "./CategorySelect";
import { FilterBar } from "./FilterBar";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";
import { OrdersTab } from "./OrdersTab";
import { RecentTab } from "./RecentTab";
import { RewardTree } from "./RewardTree";

function MemberSpendPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const [editorSubject, setEditorSubject] = useState<ItemEditorSubject>();
  const { editCategory, newCategoryButton, categoryEditorDialog } = useCategoryEditor("spend");
  const openReward = (reward: Reward) => isEditableBy(reward, memberId) && setEditorSubject({ purpose: "edit", item: reward });
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar
        actions={
          <>
            {newCategoryButton}
            <CreateButton label={t("create.rewards")} onClick={() => setEditorSubject({ purpose: "create" })} />
          </>
        }
      >
        <CategorySelect
          side="spend"
          value={categoryId}
          onSelect={setCategoryId}
        />
      </FilterBar>
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          {
            value: "catalog",
            label: t("spend.catalog"),
            content: (
              <RewardTree memberId={memberId} categoryId={categoryId} onOpen={openReward} onCategoryEdit={editCategory} />
            ),
          },
          {
            value: "cart",
            label: t("spend.cart"),
            content: <CartTab memberId={memberId} />,
          },
          {
            value: "orders",
            label: t("spend.orders"),
            content: <OrdersTab memberId={memberId} />,
          },
          {
            value: "recent",
            label: t("spend.recent"),
            content: <RecentTab memberId={memberId} />,
          },
        ]}
      />
      <ItemEditorDialog table="rewards" subject={editorSubject} onClose={() => setEditorSubject(undefined)} />
      {categoryEditorDialog}
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  return member ? <MemberSpendPage memberId={member.id} /> : null;
}
