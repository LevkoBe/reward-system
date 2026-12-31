import { useState, type ComponentType, type ReactNode } from "react";
import {
  Award,
  Check,
  EllipsisVertical,
  FolderTree,
  HardDrive,
  PackageCheck,
  Settings,
  Undo2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Badge,
  Bar,
  Body,
  Box,
  Button,
  cn,
  Collection,
  DropdownMenu,
  Icon,
  IconButton,
  Input,
  Item,
  Modal,
  Surface,
  Unit,
} from "@levkobe/c7one-dev";
import {
  approvalTermsOf,
  useEarnCommands,
  useEarnRecords,
  useFundedDeeds,
  usePublicationCommands,
  useBonusPriceByKind,
  useSpendCommands,
  useSponsorCommands,
} from "../commands/commands";
import type { Claim, Deed } from "../data/data";
import {
  claimPriceOf,
  deedPriceOf,
  partialShareOf,
  bankPriceLookupOf,
  isMentor,
  Purse,
  rewardPriceOf,
  claimBonusKinds,
  earnsClaimBonus,
  type BonusPriceByKind,
  type ClaimBonusKind,
  type DeclinedLine,
  type InboxEntry,
  type SubmissionLine,
} from "../derived/derived";
import { multipliedPrice, type Price } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { AchievementsTab } from "./AchievementsTab";
import { CatalogTab } from "./CatalogTab";
import { MembersTab } from "./MembersTab";
import { SettingsTab } from "./SettingsTab";
import { StorageTab } from "./StorageTab";
import { CoinBadge, PurseBadges } from "./CoinBadge";
import { EstimateMark } from "./EstimateMark";
import { ItemTextLists } from "./ItemTextLists";
import { ApprovalTermsInput } from "./ApprovalTermsInput";
import { useCoins } from "./useCoins";
import { useMemberNameById } from "./useMemberNameById";
import { useSharedInbox, type InboxRowContext } from "./useInbox";
import { partialWorkTextOf } from "./partialWorkText";
import { useSubmissionLineLabel } from "./useSubmissionLineLabel";

type EntryOfKind<Kind extends InboxEntry["kind"]> = Extract<InboxEntry, { kind: Kind }>;

type RowProps<Kind extends InboxEntry["kind"]> = { entry: EntryOfKind<Kind>; context: InboxRowContext };

const toolPanels = ["achievements", "catalog", "members", "settings", "storage"] as const;
type ToolPanel = (typeof toolPanels)[number];

const panelByTool: Record<ToolPanel, ComponentType> = {
  achievements: AchievementsTab,
  catalog: CatalogTab,
  members: MembersTab,
  settings: SettingsTab,
  storage: StorageTab,
};

const iconByTool = { achievements: Award, catalog: FolderTree, members: Users, settings: Settings, storage: HardDrive };

function claimTitleOf(claim: Claim, deed: Deed): string {
  const partialShare = partialShareOf(claim);
  if (partialShare !== undefined) return partialWorkTextOf(deed.name, partialShare);
  return `${deed.name} ${claim.sign > 0 ? "+1" : "−1"}`;
}

interface Request {
  memberId: string;
  at: string;
  note?: string;
}

function useRequesterAndTime(request: Request): string {
  const { locale } = useI18n();
  const nameById = useMemberNameById();
  return `${nameById.get(request.memberId) ?? ""} · ${new Date(request.at).toLocaleString(locale)}`;
}

function useRequestDescription(kindLabel: string, request: Request): string {
  const note = request.note ? ` · ${request.note}` : "";
  return `${kindLabel} · ${useRequesterAndTime(request)}${note}`;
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

type PublicationRequest = "writtenDeed" | "storeCopy" | "itemEdit" | "newItem";

function publicationRequestOf(entry: EntryOfKind<"publication">): PublicationRequest {
  if (entry.table === "deeds") return entry.item.origin === "written" ? "writtenDeed" : "storeCopy";
  return entry.replaced ? "itemEdit" : "newItem";
}

function DeedTerms({ deed }: { deed: Deed }) {
  if (deed.estimate === undefined && deed.examples === undefined && deed.steps === undefined) return null;
  return (
    <Box flow="column" width="fill" className="gap-2">
      <EstimateMark deed={deed} />
      <ItemTextLists item={deed} />
    </Box>
  );
}

function DecisionMeaning({ verb, meaning }: { verb: string; meaning: string }) {
  return (
    <Body size="sm" muted>
      <Unit as="span" className="font-medium">
        {verb}:
      </Unit>{" "}
      {meaning}
    </Body>
  );
}

function PublicationRow({ entry }: RowProps<"publication">) {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const { approve, decline } = usePublicationCommands(entry.table);
  const [terms, setTerms] = useState(() => approvalTermsOf(entry.table, entry.replaced ?? entry.item));
  const request = publicationRequestOf(entry);
  const sentenceValues = {
    name: entry.item.ownerId ? nameById.get(entry.item.ownerId) ?? "" : "",
    item: (entry.replaced ?? entry.item).name,
  };
  return (
    <Surface
      elevated
      title={entry.item.name}
      description={t(`inbox.ask.${request}`, sentenceValues)}
      footer={
        <Box flow="column" width="fill" className="gap-2">
          <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2">
            <ApprovalTermsInput table={entry.table} terms={terms} onTermsChange={setTerms} />
            <Button tone="success" onClick={() => approve(entry.item, terms)}>
              <Icon icon={Check} />
              {t("inbox.approve")}
            </Button>
            <Button variant="ghost" tone="error" onClick={() => decline(entry.item)}>
              <Icon icon={X} />
              {t("inbox.decline")}
            </Button>
          </Box>
          <DecisionMeaning verb={t("inbox.approve")} meaning={t(`inbox.approveMeans.${request}`, sentenceValues)} />
          <DecisionMeaning verb={t("inbox.decline")} meaning={t(`inbox.declineMeans.${request}`, sentenceValues)} />
        </Box>
      }
    >
      {entry.table === "deeds" && <DeedTerms deed={entry.item} />}
    </Surface>
  );
}

type NoteByDeclinedLine = ReadonlyMap<string, string>;

interface LineDeclineProps {
  line: SubmissionLine;
  declinedNote: string | undefined;
  onDeclinedNoteChange: (lineKey: string, declinedNote: string | undefined) => void;
}

function LineDeclineToggle({ line, declinedNote, onDeclinedNoteChange }: LineDeclineProps) {
  const { t } = useI18n();
  const isDeclined = declinedNote !== undefined;
  return (
    <IconButton
      variant="ghost"
      tone={isDeclined ? "accent" : "error"}
      label={t(isDeclined ? "inbox.payLine" : "inbox.declineLine")}
      icon={isDeclined ? Undo2 : X}
      onClick={() => onDeclinedNoteChange(line.key, isDeclined ? undefined : "")}
    />
  );
}

function DeclineNoteInput({ line, declinedNote, onDeclinedNoteChange }: LineDeclineProps) {
  const { t } = useI18n();
  return (
    <Input
      aria-label={t("inbox.declineNote")}
      placeholder={t("inbox.declineNote")}
      value={declinedNote}
      onChange={(event) => onDeclinedNoteChange(line.key, event.target.value)}
    />
  );
}

interface SubmissionLinesProps {
  lines: readonly SubmissionLine[];
  noteByDeclinedLine: NoteByDeclinedLine;
  onDeclinedNoteChange: (lineKey: string, declinedNote: string | undefined) => void;
}

const bonusTitleKeyByKind = { roll: "earn.rolled", star: "deed.starred" } as const satisfies Record<ClaimBonusKind, string>;

function lineBonusOf(kind: ClaimBonusKind, line: SubmissionLine, bonusPriceByKind: BonusPriceByKind): Price {
  const bonusClaims = line.claims.filter((claim) => earnsClaimBonus(kind, claim, line.deed));
  return multipliedPrice(bonusPriceByKind[kind], bonusClaims.length);
}

function LineBonusBadges({ line, bonusPriceByKind }: { line: SubmissionLine; bonusPriceByKind: BonusPriceByKind }) {
  const { t } = useI18n();
  const coins = useCoins();
  return claimBonusKinds.map((kind) => {
    const bonus = lineBonusOf(kind, line, bonusPriceByKind);
    if (bonus.count <= 0) return null;
    return (
      <Badge key={kind} variant="accent" title={t(bonusTitleKeyByKind[kind])}>
        {t("inbox.bonus", { amount: coins.price(bonus) })}
      </Badge>
    );
  });
}

function SubmissionLines({ lines, noteByDeclinedLine, onDeclinedNoteChange }: SubmissionLinesProps) {
  const bonusPriceByKind = useBonusPriceByKind();
  const labelOf = useSubmissionLineLabel();
  return (
    <Box flow="column" width="fill" className="gap-1 text-sm">
      {lines.map((line) => {
        const declinedNote = noteByDeclinedLine.get(line.key);
        const isDeclined = declinedNote !== undefined;
        const declineProps = { line, declinedNote, onDeclinedNoteChange };
        return (
          <Item
            key={line.key}
            data-submission-line={isDeclined ? "declined" : "paid"}
            className={cn((line.netCount < 0 || isDeclined) && "text-fg-muted")}
            description={isDeclined ? <DeclineNoteInput {...declineProps} /> : undefined}
            trailing={
              <Box flow="row" className="inline-flex items-center gap-2">
                {!isDeclined && <LineBonusBadges line={line} bonusPriceByKind={bonusPriceByKind} />}
                <PurseBadges purse={line.purse} />
                <LineDeclineToggle {...declineProps} />
              </Box>
            }
          >
            {labelOf(line)}
          </Item>
        );
      })}
    </Box>
  );
}

function declinedLinesOf(lines: readonly SubmissionLine[], noteByDeclinedLine: NoteByDeclinedLine): DeclinedLine[] {
  return lines.flatMap((line) => {
    const note = noteByDeclinedLine.get(line.key);
    return note === undefined ? [] : [{ claims: line.claims, note: note.trim() || undefined }];
  });
}

function withDeclinedNote(noteByDeclinedLine: NoteByDeclinedLine, lineKey: string, declinedNote: string | undefined): NoteByDeclinedLine {
  const changed = new Map(noteByDeclinedLine);
  if (declinedNote === undefined) changed.delete(lineKey);
  else changed.set(lineKey, declinedNote);
  return changed;
}

function SubmissionRow({ entry }: RowProps<"submission">) {
  const { t } = useI18n();
  const { reviewSubmission } = useEarnCommands();
  const { submission, lines } = entry;
  const [noteByDeclinedLine, setNoteByDeclinedLine] = useState<NoteByDeclinedLine>(new Map());
  const earnRecords = useEarnRecords();
  const deeds = useFundedDeeds();
  const paidClaims = lines.filter((line) => !noteByDeclinedLine.has(line.key)).flatMap((line) => line.claims);
  const payout = earnRecords.payoutOfClaims(paidClaims, bankPriceLookupOf(deeds));
  return (
    <Surface
      elevated
      title={t("inbox.kind.submission")}
      description={useRequesterAndTime(submission)}
      footer={
        <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2">
          <Unit as="span" className="text-sm font-medium">
            <PurseBadges purse={payout} />
          </Unit>
          <Button tone="success" onClick={() => reviewSubmission(submission, "approved", declinedLinesOf(lines, noteByDeclinedLine))}>
            <Icon icon={Check} />
            {t("inbox.pay")}
          </Button>
          <RejectButton onReject={() => reviewSubmission(submission, "rejected")} />
        </Box>
      }
    >
      <SubmissionLines
        lines={lines}
        noteByDeclinedLine={noteByDeclinedLine}
        onDeclinedNoteChange={(lineKey, declinedNote) =>
          setNoteByDeclinedLine((current) => withDeclinedNote(current, lineKey, declinedNote))
        }
      />
    </Surface>
  );
}

function OrderRow({ entry }: RowProps<"order">) {
  const { t } = useI18n();
  const { reviewOrder, deliver } = useSpendCommands();
  const coins = useCoins();
  const { order, reward, isApproved } = entry;
  return (
    <RequestRow title={reward.name} description={useRequestDescription(t("inbox.kind.order"), order)} price={rewardPriceOf(reward)}>
      {reward.priceCap !== undefined && <Body size="sm" muted>{coins.priceCap(reward.priceCap)}</Body>}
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
  const price = claimPriceOf(claim, deedPriceOf(deed));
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
  submission: SubmissionRow,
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

export function InboxPage() {
  const { t } = useI18n();
  const { entries, context } = useSharedInbox();
  const { member } = context;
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
        maxWidth="56rem"
        maxHeight="90vh"
        className="overflow-y-auto"
      >
        {ToolPanelContent && <ToolPanelContent />}
      </Modal>
    </Box>
  );
}
