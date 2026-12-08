import { Check, PackageCheck, X } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import { useSpendCommands, useSpendRecords } from "../commands/commands";
import { RecordTable, type Order } from "../data/data";
import type { OrderState } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

const orderColumns = ["memberId", "rewardId", "at"] as const;

export function OrdersReviewTab() {
  const { t } = useI18n();
  const records = useSpendRecords();
  const { reviewOrder, deliver } = useSpendCommands();
  const inState = (state: OrderState) => (order: Order) =>
    records.orderState(order) === state;

  const approve: RecordAction<Order> = {
    label: t("admin.approve"),
    icon: Check,
    tone: "success",
    run: (order) => reviewOrder(order, "approved"),
  };
  const reject: RecordAction<Order> = {
    label: t("admin.reject"),
    icon: X,
    tone: "error",
    run: (order) => reviewOrder(order, "rejected"),
  };
  const deliverAction: RecordAction<Order> = {
    label: t("admin.deliver"),
    icon: PackageCheck,
    tone: "accent",
    run: deliver,
  };

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface elevated title={t("admin.awaitingReview")}>
        <RecordTable
          table="orders"
          columns={orderColumns}
          filter={inState("placed")}
          sort={{ by: "at", direction: "asc" }}
          actions={[approve, reject]}
          emptyMessage={t("admin.noAwaiting")}
        />
      </Surface>
      <Surface elevated title={t("admin.approvedOrders")}>
        <RecordTable
          table="orders"
          columns={orderColumns}
          filter={inState("approved")}
          sort={{ by: "at", direction: "asc" }}
          actions={[deliverAction]}
          emptyMessage={t("admin.noApproved")}
        />
      </Surface>
    </Box>
  );
}
