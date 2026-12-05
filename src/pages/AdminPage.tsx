import { SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { OrdersReviewTab } from "./OrdersReviewTab";
import { ReviewTab } from "./ReviewTab";

export function AdminPage() {
  const { t } = useI18n();
  return (
    <SlideTabs
      width="fill"
      height="fill"
      items={[
        { value: "review", label: t("admin.review"), content: <ReviewTab /> },
        { value: "orders", label: t("admin.orders"), content: <OrdersReviewTab /> },
      ]}
    />
  );
}
