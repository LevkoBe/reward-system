import { useState } from "react";
import { Box, SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { anyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { CategorySelect } from "./CategorySelect";
import { FilterBar } from "./FilterBar";
import { IdeasTab } from "./IdeasTab";
import { OrdersTab } from "./OrdersTab";
import { RecentTab } from "./RecentTab";
import { RewardTree } from "./RewardTree";

function MemberSpendPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar>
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
            content: <RewardTree memberId={memberId} categoryId={categoryId} />,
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
          {
            value: "ideas",
            label: t("spend.ideas"),
            content: <IdeasTab memberId={memberId} />,
          },
        ]}
      />
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  return member ? <MemberSpendPage memberId={member.id} /> : null;
}
