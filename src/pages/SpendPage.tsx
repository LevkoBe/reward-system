import { useState } from "react";
import { Box, SlideTabs } from "@levkobe/c7one-dev";
import type { Reward } from "../data/data";
import { isEditableBy, isMentor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { anyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { CategorySelect } from "./CategorySelect";
import { FilterBar } from "./FilterBar";
import { OrdersTab } from "./OrdersTab";
import { RecentTab } from "./RecentTab";
import { RewardTree } from "./RewardTree";
import { useCatalogEditing } from "./useCatalogEditing";

function useRewardEditing(memberId: string) {
  const editing = useCatalogEditing("spend");
  const openReward = (reward: Reward) => isEditableBy(reward, memberId) && editing.editItem(reward);
  return { ...editing, openReward };
}

function MemberSpendPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const { openReward, editCategory, createButtons, editorDialogs } = useRewardEditing(memberId);
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar actions={createButtons}>
        <CategorySelect side="spend" value={categoryId} onSelect={setCategoryId} />
      </FilterBar>
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          {
            value: "catalog",
            label: t("spend.catalog"),
            content: (
              <RewardTree purpose="buy" memberId={memberId} categoryId={categoryId} onOpen={openReward} onCategoryEdit={editCategory} />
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
      {editorDialogs}
    </Box>
  );
}

function MentorSpendPage({ memberId }: { memberId: string }) {
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const { openReward, editCategory, createButtons, editorDialogs } = useRewardEditing(memberId);
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar actions={createButtons}>
        <CategorySelect side="spend" value={categoryId} onSelect={setCategoryId} />
      </FilterBar>
      <RewardTree purpose="edit" memberId={memberId} categoryId={categoryId} onOpen={openReward} onCategoryEdit={editCategory} />
      {editorDialogs}
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  if (!member) return null;
  return isMentor(member) ? <MentorSpendPage memberId={member.id} /> : <MemberSpendPage memberId={member.id} />;
}
