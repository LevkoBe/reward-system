import { useMemo } from "react";
import { Box, Button, EmptyMessage, Icon, Modal, type IconSource } from "@levkobe/c7one-dev";
import { TreeView } from "@levkobe/c7one-dev/graph";
import { Landmark, Plus, UserRound } from "lucide-react";
import { usePublications, useStoreDeeds } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { bankStoreOwnership, catalogEntries, deedPriceOf, emptyCategoryFilterOf, hideEmptyCategories, rowById, storeSectionsOf, type EmptyCategories } from "../derived/derived";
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
  const storeDeeds = useStoreDeeds();
  const publications = usePublications();
  const nameById = useMemberNameById();
  const isMentorView = useIsMentorView();
  const deedById = useMemo(() => rowById(storeDeeds), [storeDeeds]);
  const clipboard = useDeedTreeClipboard(deedById, isMentorView ? bankStoreOwnership : undefined);

  const items = useMemo(() => {
    const leafOf = (deed: Deed): PaidLeaf => ({
      value: deed.id,
      label: deed.name,
      price: deedPriceOf(deed),
      payment: publications.deedPaymentSeenBy(memberId, deed),
      isStarred: isMentorView && deed.starred === true,
      examples: deed.examples,
      steps: deed.steps,
      title: estimateTextOf(deed, locale),
    });
    const sectionOf = (label: string, icon: IconSource, deeds: readonly Deed[], ownerId?: string) => ({
      kind: "section" as const,
      value: ownerId ?? commonSectionValue,
      label,
      icon,
      ownerId,
      deeds,
      items: catalogEntries(
        categories,
        "earn",
        deeds,
        leafOf,
        t("category.uncategorized"),
        ownerId === undefined ? emptyCategoryFilterOf(emptyCategories, memberId) : hideEmptyCategories,
      ),
    });
    const { commonDeeds, deedsByOwnerId } = storeSectionsOf(storeDeeds, new Set(nameById.keys()));
    const ownerSections = [...deedsByOwnerId]
      .map(([ownerId, deeds]) => sectionOf(nameById.get(ownerId)!, UserRound, deeds, ownerId))
      .sort((left, right) => left.label.localeCompare(right.label, locale));
    const commonSection = sectionOf(t("store.common"), Landmark, commonDeeds);
    const commonSections = commonSection.items.length > 0 ? [commonSection] : [];
    return [...commonSections, ...ownerSections];
  }, [categories, storeDeeds, publications, nameById, locale, t, emptyCategories, memberId, isMentorView]);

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

function StoreDeedDetails({ memberId, storeDeed }: { memberId: string; storeDeed: Deed }) {
  const publications = usePublications();
  return (
    <Box flow="column" width="fill" data-store-deed="" className="gap-3">
      <Box flow="row" width="fill" className="inline-flex items-center gap-2">
        <CoinBadge price={deedPriceOf(storeDeed)} />
        <PaymentChip payment={publications.deedPaymentSeenBy(memberId, storeDeed)} />
      </Box>
      <EstimateMark deed={storeDeed} />
      <ItemTextLists item={storeDeed} />
    </Box>
  );
}

interface StoreDeedDialogProps {
  memberId: string;
  storeDeed: Deed | undefined;
  onAdd: (storeDeed: Deed) => void;
  onClose: () => void;
}

export function StoreDeedDialog({ memberId, storeDeed, onAdd, onClose }: StoreDeedDialogProps) {
  const { t } = useI18n();
  const addButton = storeDeed && (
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
      {storeDeed && <StoreDeedDetails memberId={memberId} storeDeed={storeDeed} />}
    </Modal>
  );
}
