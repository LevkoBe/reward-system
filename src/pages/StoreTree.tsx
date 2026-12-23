import { useMemo } from "react";
import { Box, Button, EmptyMessage, Icon, Modal, type IconSource } from "@levkobe/c7one-dev";
import { TreeView } from "@levkobe/c7one-dev/graph";
import { Landmark, Plus, UserRound } from "lucide-react";
import { usePublications, useSourceDeedOf, useStoreDeeds } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { bankStoreOwnership, catalogEntries, deedPriceOf, emptyCategoryFilterOf, hideEmptyCategories, isStoreCopy, rowById, storeCopiesByOwnerId, storePaymentOf, storeSectionsOf, type EmptyCategories } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useNodeTone } from "../look/look";
import { useIsMentorView } from "../session/session";
import { useCatalogLeafFilter, useCatalogTreeActions, type CatalogNodeActions } from "./catalogTreeActions";
import type { CatalogView } from "./catalogView";
import { CoinBadge } from "./CoinBadge";
import { EstimateMark } from "./EstimateMark";
import { estimateTextOf } from "./estimateText";
import { ItemTextLists } from "./ItemTextLists";
import { PaymentChip } from "./PaymentChip";
import { paidLeafRimMarkers, type PaidLeaf } from "./pricedLeaf";
import { titledTreeNodes } from "./titledTreeNodes";
import { useDeedTreeClipboard } from "./deedClipboard";
import { useMemberNameById } from "./useMemberNameById";

const commonSectionValue = "common";

function noMetrics() {
  return {};
}

interface StoreTreeProps {
  memberId: string;
  view: CatalogView;
  onOpen: (storeDeed: Deed) => void;
  emptyCategories: EmptyCategories;
  nodeActions: CatalogNodeActions;
}

export function StoreTree({ memberId, view, emptyCategories, onOpen, nodeActions }: StoreTreeProps) {
  const { t, locale } = useI18n();
  const categories = useRows("categories");
  const storeDeeds = useStoreDeeds(memberId);
  const allDeeds = useRows("deeds");
  const publications = usePublications();
  const nameById = useMemberNameById();
  const isMentorView = useIsMentorView();
  const copiesByOwnerId = useMemo(() => (isMentorView ? storeCopiesByOwnerId(allDeeds) : new Map<string, Deed[]>()), [isMentorView, allDeeds]);
  const deedById = useMemo(() => rowById([...storeDeeds, ...[...copiesByOwnerId.values()].flat()]), [storeDeeds, copiesByOwnerId]);
  const sourceDeedOf = useSourceDeedOf();
  const clipboard = useDeedTreeClipboard(deedById, isMentorView ? bankStoreOwnership : undefined);

  const items = useMemo(() => {
    const storeLeafOf = (deed: Deed): PaidLeaf => ({
      value: deed.id,
      label: deed.name,
      price: deedPriceOf(deed),
      payment: storePaymentOf(deed),
      isStarred: isMentorView && sourceDeedOf(deed)?.starred === true,
      examples: deed.examples,
      steps: deed.steps,
      title: estimateTextOf(deed, locale),
    });
    const copyLeafOf = (copy: Deed): PaidLeaf => ({ ...storeLeafOf(copy), payment: publications.deedPaymentOf(copy), isStarred: false, disabled: true });
    const leafOf = (deed: Deed) => (isStoreCopy(deed) ? copyLeafOf(deed) : storeLeafOf(deed));
    const sectionOf = (label: string, icon: IconSource, deeds: readonly Deed[], authorId?: string) => ({
      kind: "section" as const,
      value: authorId ?? commonSectionValue,
      label,
      icon,
      authorId,
      deeds,
      items: catalogEntries(
        categories,
        "earn",
        [...deeds, ...((authorId && copiesByOwnerId.get(authorId)) || [])],
        leafOf,
        t("category.uncategorized"),
        authorId === undefined ? emptyCategoryFilterOf(emptyCategories, memberId) : hideEmptyCategories,
      ),
    });
    const { commonDeeds, deedsByAuthorId } = storeSectionsOf(storeDeeds, new Set(nameById.keys()));
    const authorIds = new Set([...deedsByAuthorId.keys(), ...copiesByOwnerId.keys()].filter((authorId) => nameById.has(authorId)));
    const authorSections = [...authorIds]
      .map((authorId) => sectionOf(nameById.get(authorId)!, UserRound, deedsByAuthorId.get(authorId) ?? [], authorId))
      .sort((left, right) => left.label.localeCompare(right.label, locale));
    const commonSection = sectionOf(t("store.common"), Landmark, commonDeeds);
    const commonSections = commonSection.items.length > 0 ? [commonSection] : [];
    return [...commonSections, ...authorSections];
  }, [categories, storeDeeds, copiesByOwnerId, publications, nameById, locale, t, emptyCategories, memberId, isMentorView, sourceDeedOf]);

  const isShown = useCatalogLeafFilter(deedById, view, "earn");
  const nodeTone = useNodeTone(deedById, view.colorBy);
  const treeActions = useCatalogTreeActions<Deed>({ rowById: deedById, open: onOpen, nodeActions });

  if (items.length === 0) return <EmptyMessage message={t("store.empty")} />;
  return (
    <TreeView<PaidLeaf>
      items={items}
      filter={isShown}
      layout="vertical"
      nodeTone={nodeTone}
      metrics={noMetrics}
      rimMarkers={paidLeafRimMarkers}
      {...treeActions}
      {...clipboard}
      storageKey="reward-system:tree:store"
      slots={titledTreeNodes}
    />
  );
}

function StoreDeedDetails({ storeDeed }: { storeDeed: Deed }) {
  return (
    <Box flow="column" width="fill" data-store-deed="" className="gap-3">
      <Box flow="row" width="fill" className="inline-flex items-center gap-2">
        <CoinBadge price={deedPriceOf(storeDeed)} />
        <PaymentChip payment={storePaymentOf(storeDeed)} />
      </Box>
      <EstimateMark deed={storeDeed} />
      <ItemTextLists item={storeDeed} />
    </Box>
  );
}

interface StoreDeedDialogProps {
  storeDeed: Deed | undefined;
  onAdd?: (storeDeed: Deed) => void;
  onClose: () => void;
}

export function StoreDeedDialog({ storeDeed, onAdd, onClose }: StoreDeedDialogProps) {
  const { t } = useI18n();
  const addButton = storeDeed && onAdd && (
    <Button
      onClick={() => {
        onAdd(storeDeed);
        onClose();
      }}
    >
      <Icon icon={Plus} />
      {t("store.add")}
    </Button>
  );
  return (
    <Modal open={storeDeed !== undefined} onOpenChange={(open) => !open && onClose()} title={storeDeed?.name} footer={addButton}>
      {storeDeed && <StoreDeedDetails storeDeed={storeDeed} />}
    </Modal>
  );
}
