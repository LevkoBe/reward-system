import { useState } from "react";
import { Plus } from "lucide-react";
import { Box, Button, Icon, SlideTabs } from "@levkobe/c7one-dev";
import type { Reward } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { anyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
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
  const openReward = (reward: Reward) => setEditorSubject({ purpose: "edit", item: reward });
  const newRewardButton = (
    <Button variant="secondary" size="sm" onClick={() => setEditorSubject({ purpose: "create" })}>
      <Icon icon={Plus} />
      {t("create.rewards")}
    </Button>
  );
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar actions={newRewardButton}>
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
            content: <RewardTree memberId={memberId} categoryId={categoryId} onOpen={openReward} />,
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
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  return member ? <MemberSpendPage memberId={member.id} /> : null;
}
