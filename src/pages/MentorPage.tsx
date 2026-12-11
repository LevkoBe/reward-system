import { useMemo, useState, type ComponentType } from "react";
import {
  Award,
  Check,
  EllipsisVertical,
  FolderTree,
  PackageCheck,
  Settings,
  Users,
  X,
} from "lucide-react";
import {
  Badge,
  Bar,
  Box,
  Button,
  Collection,
  DropdownMenu,
  Icon,
  Input,
  Modal,
  Surface,
  Unit,
} from "@levkobe/c7one-dev";
import {
  moneyFieldByTable,
  useEarnCommands,
  useEarnRecords,
  usePublicationCommands,
  useRollBonus,
  usePublications,
  useSpendCommands,
  useSpendRecords,
} from "../commands/commands";
import { useRows } from "../data/data";
import { mentorInbox, rollBonusOf, type InboxEntry } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { AchievementsTab } from "./AchievementsTab";
import { CatalogTab } from "./CatalogTab";
import { MembersTab } from "./MembersTab";
import { SettingsTab } from "./SettingsTab";
import { useCurrency } from "./useCurrency";
import { useMemberNameById } from "./useMemberNameById";

type PublicationEntry = Extract<InboxEntry, { kind: "publication" }>;
type ClaimEntry = Extract<InboxEntry, { kind: "claim" }>;
type OrderEntry = Extract<InboxEntry, { kind: "order" }>;

const toolPanels = ["achievements", "catalog", "members", "settings"] as const;
type ToolPanel = (typeof toolPanels)[number];

const panelByTool: Record<ToolPanel, ComponentType> = {
  achievements: AchievementsTab,
  catalog: CatalogTab,
  members: MembersTab,
  settings: SettingsTab,
};

const iconByTool = { achievements: Award, catalog: FolderTree, members: Users, settings: Settings };

function moneyOf(entry: PublicationEntry): number {
  const field = moneyFieldByTable[entry.table];
  const source = entry.replaced ?? entry.item;
  return Number((source as Record<string, unknown>)[field] ?? 0);
}

function PublicationRow({ entry }: { entry: PublicationEntry }) {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const { approve, decline } = usePublicationCommands(entry.table);
  const [price, setPrice] = useState(String(moneyOf(entry)));
  const owner = entry.item.ownerId ? nameById.get(entry.item.ownerId) ?? "" : "";
  const edits = entry.replaced ? ` · ${t("inbox.edits", { name: entry.replaced.name })}` : "";
  return (
    <Surface
      elevated
      title={entry.item.name}
      description={`${t(`inbox.kind.${entry.table}`)} · ${owner}${edits}`}
      footer={
        <Box flow="row" width="fill" className="inline-flex items-center gap-2">
          <Input
            type="number"
            min={0}
            aria-label={t("inbox.price")}
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            width="24"
          />
          <Button tone="success" onClick={() => approve(entry.item, Number(price))}>
            <Icon icon={Check} />
            {t("inbox.approve")}
          </Button>
          <Button variant="ghost" tone="error" onClick={() => decline(entry.item)}>
            <Icon icon={X} />
            {t("inbox.decline")}
          </Button>
        </Box>
      }
    />
  );
}

function ClaimRow({ entry }: { entry: ClaimEntry }) {
  const { t, locale } = useI18n();
  const { amount } = useCurrency();
  const nameById = useMemberNameById();
  const { review } = useEarnCommands();
  const rollBonus = useRollBonus();
  const { claim, deed } = entry;
  const bonus = rollBonusOf(claim, rollBonus);
  const when = new Date(claim.at).toLocaleString(locale);
  const note = claim.note ? ` · ${claim.note}` : "";
  return (
    <Surface
      elevated
      title={`${deed.name} ${claim.sign > 0 ? "+1" : "−1"}`}
      description={`${t("inbox.kind.claim")} · ${nameById.get(claim.memberId) ?? ""} · ${when}${note}`}
      footer={
        <Box flow="row" width="fill" className="inline-flex items-center gap-2">
          <Unit as="span" className="text-sm font-medium">
            {amount(deed.bills * claim.sign)}
          </Unit>
          {bonus > 0 && (
            <Badge variant="accent" title={t("earn.rolled")}>
              {t("inbox.rollBonus", { amount: amount(bonus) })}
            </Badge>
          )}
          <Button tone="success" onClick={() => review(claim, "approved")}>
            <Icon icon={Check} />
            {t("inbox.pay")}
          </Button>
          <Button variant="ghost" tone="error" onClick={() => review(claim, "rejected")}>
            <Icon icon={X} />
            {t("inbox.reject")}
          </Button>
        </Box>
      }
    />
  );
}

function OrderRow({ entry }: { entry: OrderEntry }) {
  const { t, locale } = useI18n();
  const { amount } = useCurrency();
  const nameById = useMemberNameById();
  const { reviewOrder, deliver } = useSpendCommands();
  const { order, reward, isApproved } = entry;
  return (
    <Surface
      elevated
      title={reward.name}
      description={`${t("inbox.kind.order")} · ${nameById.get(order.memberId) ?? ""} · ${new Date(order.at).toLocaleString(locale)}`}
      footer={
        <Box flow="row" width="fill" className="inline-flex items-center gap-2">
          <Unit as="span" className="text-sm font-medium">
            {amount(reward.cost)}
          </Unit>
          {isApproved ? (
            <Button tone="accent" onClick={() => deliver(order)}>
              <Icon icon={PackageCheck} />
              {t("inbox.deliver")}
            </Button>
          ) : (
            <Button tone="success" onClick={() => reviewOrder(order, "approved")}>
              <Icon icon={Check} />
              {t("inbox.approve")}
            </Button>
          )}
          <Button variant="ghost" tone="error" onClick={() => reviewOrder(order, "rejected")}>
            <Icon icon={X} />
            {t("inbox.reject")}
          </Button>
        </Box>
      }
    />
  );
}

function InboxRow({ entry }: { entry: InboxEntry }) {
  if (entry.kind === "publication") return <PublicationRow entry={entry} />;
  if (entry.kind === "claim") return <ClaimRow entry={entry} />;
  return <OrderRow entry={entry} />;
}

function keyOf(entry: InboxEntry): string {
  if (entry.kind === "publication") return `${entry.table}:${entry.item.id}`;
  if (entry.kind === "claim") return `claim:${entry.claim.id}`;
  return `order:${entry.order.id}`;
}

function useMentorInbox(): InboxEntry[] {
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  const achievements = useRows("achievements");
  const publications = usePublications();
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  return useMemo(
    () =>
      mentorInbox({
        itemsByTable: { deeds, rewards, achievements },
        publications,
        earnRecords,
        spendRecords,
      }),
    [deeds, rewards, achievements, publications, earnRecords, spendRecords],
  );
}

function ToolMenu({ onOpen }: { onOpen: (tool: ToolPanel) => void }) {
  const { t } = useI18n();
  return (
    <DropdownMenu
      trigger={
        <Button variant="ghost" size="sm" aria-label={t("mentor.tools")} title={t("mentor.tools")}>
          <Icon icon={EllipsisVertical} />
        </Button>
      }
      items={toolPanels.map((tool) => ({
        label: t(`mentor.tool.${tool}`),
        icon: iconByTool[tool],
        onSelect: () => onOpen(tool),
      }))}
    />
  );
}

export function MentorPage() {
  const { t } = useI18n();
  const entries = useMentorInbox();
  const [openTool, setOpenTool] = useState<ToolPanel>();
  const ToolPanelContent = openTool && panelByTool[openTool];
  return (
    <Box flow="column" width="fill" height="fill">
      <Bar
        edge="bottom"
        leading={<Unit as="h2" className="font-heading font-semibold">{t("mentor.inbox")}</Unit>}
        trailing={<ToolMenu onOpen={setOpenTool} />}
        className="px-6 py-2"
      />
      <Box flow="column" width="fill" height="fill" className="c7-align p-6">
        <Collection
          width="fill<40rem"
          className="gap-3"
          items={entries}
          keyExtractor={keyOf}
          emptyMessage={t("mentor.inboxEmpty")}
          renderItem={(entry) => <InboxRow entry={entry} />}
        />
      </Box>
      <Modal
        open={openTool !== undefined}
        onOpenChange={(open) => !open && setOpenTool(undefined)}
        title={openTool && t(`mentor.tool.${openTool}`)}
        maxHeight="90vh"
        className="overflow-y-auto"
      >
        {ToolPanelContent && <ToolPanelContent />}
      </Modal>
    </Box>
  );
}
