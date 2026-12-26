import { History, Package, ShoppingBag, ShoppingCart } from "lucide-react";
import { Box, SlideTabs } from "@levkobe/c7one-dev";
import type { Member, Reward } from "../data/data";
import { isEditableBy, isMentor, isSponsored } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { CatalogViewFilters } from "./CatalogViewFilters";
import { FilterBar } from "./FilterBar";
import { OrdersTab } from "./OrdersTab";
import { RecentTab } from "./RecentTab";
import { RewardTree } from "./RewardTree";
import { useCatalogEditing } from "./useCatalogEditing";
import { defaultCatalogFilters, useRememberedFilters } from "./useRememberedFilters";

function useRewardEditing(member: Member) {
  const editing = useCatalogEditing("spend");
  const isEditable = (reward: Reward) => isEditableBy(reward, member.id) || (isMentor(member) && isSponsored(reward));
  const openReward = (reward: Reward) => isEditable(reward) && editing.editItem(reward);
  return { ...editing, openReward };
}

function MemberSpendPage({ member }: { member: Member }) {
  const memberId = member.id;
  const { t } = useI18n();
  const [{ view }, setFilters] = useRememberedFilters("spend", memberId, defaultCatalogFilters);
  const { openReward, nodeActions, createButtons, editorDialogs } = useRewardEditing(member);
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="spend" memberId={memberId} view={view} onViewChange={(nextView) => setFilters({ view: nextView })} />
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
              <RewardTree purpose="buy" memberId={memberId} view={view} onOpen={openReward} nodeActions={nodeActions} />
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

function MentorSpendPage({ member }: { member: Member }) {
  const memberId = member.id;
  const [{ view }, setFilters] = useRememberedFilters("spend", memberId, defaultCatalogFilters);
  const { openReward, nodeActions, createButtons, editorDialogs } = useRewardEditing(member);
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="spend" memberId={memberId} view={view} onViewChange={(nextView) => setFilters({ view: nextView })} />
      </FilterBar>
      <RewardTree purpose="edit" memberId={memberId} view={view} onOpen={openReward} nodeActions={nodeActions} />
      {editorDialogs}
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  if (!member) return null;
  return isMentor(member) ? <MentorSpendPage member={member} /> : <MemberSpendPage member={member} />;
}
