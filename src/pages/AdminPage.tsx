import { SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { AchievementsTab } from "./AchievementsTab";
import { BacklogPlanningTab } from "./BacklogTab";
import { CatalogTab } from "./CatalogTab";
import { IdeasPricingTab } from "./IdeasTab";
import { MembersTab } from "./MembersTab";
import { OrdersReviewTab } from "./OrdersReviewTab";
import { ReviewTab } from "./ReviewTab";
import { SettingsTab } from "./SettingsTab";

export function AdminPage() {
  const { t } = useI18n();
  return (
    <SlideTabs
      width="fill"
      height="fill"
      items={[
        { value: "review", label: t("admin.review"), content: <ReviewTab /> },
        {
          value: "orders",
          label: t("admin.orders"),
          content: <OrdersReviewTab />,
        },
        {
          value: "catalog",
          label: t("admin.catalog"),
          content: <CatalogTab />,
        },
        {
          value: "backlog",
          label: t("earn.backlog"),
          content: <BacklogPlanningTab />,
        },
        {
          value: "ideas",
          label: t("spend.ideas"),
          content: <IdeasPricingTab />,
        },
        {
          value: "achievements",
          label: t("admin.achievements"),
          content: <AchievementsTab />,
        },
        {
          value: "members",
          label: t("admin.members"),
          content: <MembersTab />,
        },
        {
          value: "settings",
          label: t("admin.settings"),
          content: <SettingsTab />,
        },
      ]}
    />
  );
}
