import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  Award,
  Check,
  EllipsisVertical,
  FolderTree,
  PackageCheck,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Badge,
  Bar,
  Box,
  Button,
  Collection,
  DropdownMenu,
  Icon,
  Modal,
  Surface,
  Unit,
} from "@levkobe/c7one-dev";
import {
  countFieldByTable,
  itemPriceOf,
  useEarnCommands,
  useEarnRecords,
  useFundedDeeds,
  usePublicationCommands,
  useRollBonus,
  usePublications,
  useSpendCommands,
  useSpendRecords,
  useSponsorCommands,
} from "../commands/commands";
import { useRows, type Claim, type Deed, type Member } from "../data/data";
import { claimPriceOf, inboxOf, isMentor, Purse, rewardPriceOf, rollBonusOf, type InboxEntry } from "../derived/derived";
import { useCurrentMember } from "../session/session";
import type { Price } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { AchievementsTab } from "./AchievementsTab";
import { CatalogTab } from "./CatalogTab";
import { MembersTab } from "./MembersTab";
import { SettingsTab } from "./SettingsTab";
import { CoinBadge } from "./CoinBadge";
import { PriceInput } from "./PriceInput";
import { useCoins } from "./useCoins";
import { useMemberNameById } from "./useMemberNameById";

type EntryOfKind<Kind extends InboxEntry["kind"]> = Extract<InboxEntry, { kind: Kind }>;

interface InboxRowContext {
  member: Member;
  available: Purse;
}

type RowProps<Kind extends InboxEntry["kind"]> = { entry: EntryOfKind<Kind>; context: InboxRowContext };

const toolPanels = ["achievements", "catalog", "members", "settings"] as const;
type ToolPanel = (typeof toolPanels)[number];

const panelByTool: Record<ToolPanel, ComponentType> = {
  achievements: AchievementsTab,
  catalog: CatalogTab,
  members: MembersTab,
  settings: SettingsTab,
};

const iconByTool = { achievements: Award, catalog: FolderTree, members: Users, settings: Settings };

function claimTitleOf(claim: Claim, deed: Deed): string {
  return `${deed.name} ${claim.sign > 0 ? "+1" : "−1"}`;
}

function useRequestDescription(kindLabel: string, request: { memberId: string; at: string; note?: string }): string {
  const { locale } = useI18n();
  const nameById = useMemberNameById();
  const note = request.note ? ` · ${request.note}` : "";
  return `${kindLabel} · ${nameById.get(request.memberId) ?? ""} · ${new Date(request.at).toLocaleString(locale)}${note}`;
}

function RequestRow({ title, description, price, children }: { title: string; description: string; price: Price; children: ReactNode }) {
  return (
    <Surface
      elevated
      title={title}
      description={description}
      footer={
        <Box flow="row" width="fill" className="inline-flex items-center gap-2">
          <Unit as="span" className="text-sm font-medium">
            <CoinBadge price={price} />
          </Unit>
          {children}
        </Box>
      }
    />
  );
}

function RejectButton({ onReject }: { onReject: () => void }) {
  const { t } = useI18n();
  return (
    <Button variant="ghost" tone="error" onClick={onReject}>
      <Icon icon={X} />
      {t("inbox.reject")}
    </Button>
  );
}

function PublicationRow({ entry }: RowProps<"publication">) {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const { approve, decline } = usePublicationCommands(entry.table);
  const [price, setPrice] = useState(() => itemPriceOf(entry.table, entry.replaced ?? entry.item));
  const owner = entry.item.ownerId ? nameById.get(entry.item.ownerId) ?? "" : "";
  const edits = entry.replaced ? ` · ${t("inbox.edits", { name: entry.replaced.name })}` : "";
  const fromStore = entry.table === "deeds" && entry.item.origin === "store" ? ` · ${t("inbox.fromStore")}` : "";
  return (
    <Surface
      elevated
      title={entry.item.name}
      description={`${t(`inbox.kind.${entry.table}`)} · ${owner}${edits}${fromStore}`}
      footer={
        <Box flow="row" width="fill" className="inline-flex items-center gap-2">
          <PriceInput
            price={price}
            hasCount={countFieldByTable[entry.table] !== undefined}
            onPriceChange={setPrice}
          />
          <Button tone="success" onClick={() => approve(entry.item, price)}>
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

function ClaimRow({ entry }: RowProps<"claim">) {
  const { t } = useI18n();
  const coins = useCoins();
  const { review } = useEarnCommands();
  const rollBonus = useRollBonus();
  const { claim, deed } = entry;
  const bonus = rollBonusOf(claim, rollBonus);
  return (
    <RequestRow
      title={claimTitleOf(claim, deed)}
      description={useRequestDescription(t("inbox.kind.claim"), claim)}
      price={claimPriceOf(claim, deed)}
    >
      {bonus.count > 0 && (
        <Badge variant="accent" title={t("earn.rolled")}>
          {t("inbox.rollBonus", { amount: coins.price(bonus) })}
        </Badge>
      )}
      <Button tone="success" onClick={() => review(claim, "approved")}>
        <Icon icon={Check} />
        {t("inbox.pay")}
      </Button>
      <RejectButton onReject={() => review(claim, "rejected")} />
    </RequestRow>
  );
}

function OrderRow({ entry }: RowProps<"order">) {
  const { t } = useI18n();
  const { reviewOrder, deliver } = useSpendCommands();
  const { order, reward, isApproved } = entry;
  return (
    <RequestRow title={reward.name} description={useRequestDescription(t("inbox.kind.order"), order)} price={rewardPriceOf(reward)}>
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
      <RejectButton onReject={() => reviewOrder(order, "rejected")} />
    </RequestRow>
  );
}

interface SponsorActionsProps {
  requestId: string;
  approveLabel: string;
  approveIcon: LucideIcon;
  isBlocked: boolean;
  sponsorId: string;
}

function SponsorActions({ requestId, approveLabel, approveIcon, isBlocked, sponsorId }: SponsorActionsProps) {
  const { t } = useI18n();
  const { review } = useSponsorCommands(sponsorId);
  return (
    <>
      <Button
        tone="success"
        disabled={isBlocked}
        title={isBlocked ? t("inbox.notEnough") : undefined}
        onClick={() => review(requestId, "approved")}
      >
        <Icon icon={approveIcon} />
        {approveLabel}
      </Button>
      <RejectButton onReject={() => review(requestId, "rejected")} />
    </>
  );
}

function canAfford(available: Purse, price: Price): boolean {
  return price.count <= 0 || available.shortfallOf(Purse.of([price])).isEmpty();
}

function SponsoredClaimRow({ entry, context }: RowProps<"sponsoredClaim">) {
  const { t } = useI18n();
  const { claim, deed } = entry;
  const price = claimPriceOf(claim, deed);
  return (
    <RequestRow title={claimTitleOf(claim, deed)} description={useRequestDescription(t("inbox.kind.sponsoredClaim"), claim)} price={price}>
      <SponsorActions
        requestId={claim.id}
        approveLabel={t("inbox.pay")}
        approveIcon={Check}
        isBlocked={!canAfford(context.available, price)}
        sponsorId={context.member.id}
      />
    </RequestRow>
  );
}

function SponsoredOrderRow({ entry, context }: RowProps<"sponsoredOrder">) {
  const { t } = useI18n();
  const { order, reward } = entry;
  return (
    <RequestRow
      title={reward.name}
      description={useRequestDescription(t("inbox.kind.sponsoredOrder"), order)}
      price={rewardPriceOf(reward)}
    >
      <SponsorActions
        requestId={order.id}
        approveLabel={t("inbox.deliver")}
        approveIcon={PackageCheck}
        isBlocked={false}
        sponsorId={context.member.id}
      />
    </RequestRow>
  );
}

const rowByKind: { [Kind in InboxEntry["kind"]]: ComponentType<RowProps<Kind>> } = {
  publication: PublicationRow,
  claim: ClaimRow,
  order: OrderRow,
  sponsoredClaim: SponsoredClaimRow,
  sponsoredOrder: SponsoredOrderRow,
};

function InboxRow<Kind extends InboxEntry["kind"]>({ entry, context }: RowProps<Kind>) {
  const Row = rowByKind[entry.kind] as ComponentType<RowProps<Kind>>;
  return <Row entry={entry} context={context} />;
}

function keyOf(entry: InboxEntry): string {
  return `${entry.kind}:${entry.id}`;
}

function useInbox(member: Member) {
  const deeds = useFundedDeeds();
  const rewards = useRows("rewards");
  const achievements = useRows("achievements");
  const publications = usePublications();
  const earnRecords = useEarnRecords();
  const spendRecords = useSpendRecords();
  return useMemo(
    () => ({
      entries: inboxOf({ itemsByTable: { deeds, rewards, achievements }, publications, earnRecords, spendRecords }, member),
      context: { member, available: spendRecords.available(member.id) },
    }),
    [deeds, rewards, achievements, publications, earnRecords, spendRecords, member],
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

function MemberInbox({ member }: { member: Member }) {
  const { t } = useI18n();
  const { entries, context } = useInbox(member);
  const [openTool, setOpenTool] = useState<ToolPanel>();
  const ToolPanelContent = openTool && panelByTool[openTool];
  return (
    <Box flow="column" width="fill" height="fill">
      <Bar
        edge="bottom"
        leading={<Unit as="h2" className="font-heading font-semibold">{t("mentor.inbox")}</Unit>}
        trailing={isMentor(member) ? <ToolMenu onOpen={setOpenTool} /> : undefined}
        className="px-6 py-2"
      />
      <Box flow="column" width="fill" height="fill" className="c7-align p-6">
        <Collection
          width="fill<40rem"
          className="gap-3"
          items={entries}
          keyExtractor={keyOf}
          emptyMessage={t("mentor.inboxEmpty")}
          renderItem={(entry) => <InboxRow entry={entry} context={context} />}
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

export function InboxPage() {
  const member = useCurrentMember();
  return member ? <MemberInbox member={member} /> : null;
}
