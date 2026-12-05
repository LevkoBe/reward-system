import { Box, SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { CartTab } from "./CartTab";
import { OrdersTab } from "./OrdersTab";
import { RecentTab } from "./RecentTab";
import { RewardTree } from "./RewardTree";

function MemberSpendPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          { value: "catalog", label: t("spend.catalog"), content: <RewardTree memberId={memberId} /> },
          { value: "cart", label: t("spend.cart"), content: <CartTab memberId={memberId} /> },
          { value: "orders", label: t("spend.orders"), content: <OrdersTab memberId={memberId} /> },
          { value: "recent", label: t("spend.recent"), content: <RecentTab memberId={memberId} /> },
        ]}
      />
    </Box>
  );
}

export function SpendPage() {
  const member = useCurrentMember();
  return member ? <MemberSpendPage memberId={member.id} /> : null;
}
