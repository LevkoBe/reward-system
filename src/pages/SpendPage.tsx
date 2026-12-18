import { useState } from "react";
import { History, Package, ShoppingBag, ShoppingCart } from "lucide-react";
import { Box, SlideTabs } from "@levkobe/c7one-dev";
import type { Reward } from "../data/data";
import { isEditableBy, isMentor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { defaultCatalogView } from "./catalogView";
import { CatalogViewFilters } from "./CatalogViewFilters";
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
  const [view, setView] = useState(defaultCatalogView);
  const { openReward, editCategory, createButtons, editorDialogs } = useRewardEditing(memberId);
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="spend" memberId={memberId} view={view} onViewChange={setView} />
      </FilterBar>
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          {
            value: "catalog",
            icon: ShoppingBag,
            label: t("spend.catalog"),
            content: (
              <RewardTree purpose="buy" memberId={memberId} view={view} onOpen={openReward} onCategoryEdit={editCategory} />
            ),
          },
          {
            value: "cart",
            icon: ShoppingCart,
            label: t("spend.cart"),
            content: <CartTab memberId={memberId} />,
          },
          {
            value: "orders",
            icon: Package,
            label: t("spend.orders"),
            content: <OrdersTab memberId={memberId} />,
          },
          {
            value: "recent",
            icon: History,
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
  const [view, setView] = useState(defaultCatalogView);
  const { openReward, editCategory, createButtons, editorDialogs } = useRewardEditing(memberId);
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="spend" memberId={memberId} view={view} onViewChange={setView} />
      </FilterBar>
      <RewardTree purpose="edit" memberId={memberId} view={view} onOpen={openReward} onCategoryEdit={editCategory} />
      {editorDialogs}
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  if (!member) return null;
  return isMentor(member) ? <MentorSpendPage memberId={member.id} /> : <MemberSpendPage memberId={member.id} />;
}
