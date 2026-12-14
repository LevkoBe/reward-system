import { useMemo } from "react";
import { Body, Box, Button, EmptyMessage, Icon, Modal, type IconSource } from "@levkobe/c7one-dev";
import { TreeView } from "@levkobe/c7one-dev/graph";
import { Landmark, Plus, UserRound } from "lucide-react";
import { usePublications, useStoreDeeds } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, deedPriceOf, rowById, storeFundingOf, storeSectionsOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useNodeTone } from "../look/look";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import { useCatalogTreeActions, useCategoryLeafFilter } from "./catalogTreeActions";
import { CoinBadge } from "./CoinBadge";
import { EstimateMark } from "./EstimateMark";
import { estimateTextOf } from "./estimateText";
import { ExamplesList } from "./ItemExamples";
import { pricedLeafRimMarkers, type PricedLeaf } from "./pricedLeaf";
import { titledTreeNodes } from "./titledTreeNodes";
import { useMemberNameById } from "./useMemberNameById";

function noMetrics() {
  return {};
}

interface StoreTreeProps {
  memberId: string;
  categoryIds: readonly string[];
  onOpen: (storeDeed: Deed) => void;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

export function StoreTree({ memberId, categoryIds, onOpen, onCategoryEdit }: StoreTreeProps) {
  const { t, locale } = useI18n();
  const categories = useRows("categories");
  const storeDeeds = useStoreDeeds(memberId);
  const publications = usePublications();
  const nameById = useMemberNameById();
  const deedById = useMemo(() => rowById(storeDeeds), [storeDeeds]);

  const items = useMemo(() => {
    const leafOf = (deed: Deed): PricedLeaf => ({
      value: deed.id,
      label: deed.name,
      price: deedPriceOf(deed),
      status: publications.statusOf(deed),
      examples: deed.examples,
      title: estimateTextOf(deed, locale),
    });
    const sectionOf = (label: string, icon: IconSource, deeds: readonly Deed[]) => ({
      label,
      icon,
      items: catalogEntries(categories, "earn", deeds, leafOf, t("category.uncategorized")),
    });
    const { commonDeeds, deedsByAuthorId } = storeSectionsOf(storeDeeds);
    const authorSections = [...deedsByAuthorId]
      .map(([authorId, deeds]) => sectionOf(nameById.get(authorId) ?? "", UserRound, deeds))
      .sort((left, right) => left.label.localeCompare(right.label, locale));
    const commonSections = commonDeeds.length > 0 ? [sectionOf(t("store.common"), Landmark, commonDeeds)] : [];
    return [...commonSections, ...authorSections];
  }, [categories, storeDeeds, publications, nameById, locale, t]);

  const isShown = useCategoryLeafFilter(deedById, categoryIds, "earn");
  const nodeTone = useNodeTone(deedById);
  const treeActions = useCatalogTreeActions<Deed>({ rowById: deedById, open: onOpen, onCategoryEdit });

  if (items.length === 0) return <EmptyMessage message={t("store.empty")} />;
  return (
    <TreeView<PricedLeaf>
      items={items}
      filter={isShown}
      layout="vertical"
      nodeTone={nodeTone}
      metrics={noMetrics}
      rimMarkers={pricedLeafRimMarkers}
      {...treeActions}
      storageKey="reward-system:tree:store"
      slots={titledTreeNodes}
    />
  );
}

function usePayerText(storeDeed: Deed): string {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const funding = storeFundingOf(storeDeed);
  if (funding.payer === "bank") return t("store.paidByBank");
  return t("store.paidBy", { name: (funding.sponsorId && nameById.get(funding.sponsorId)) ?? "" });
}

function StoreDeedDetails({ storeDeed }: { storeDeed: Deed }) {
  const payerText = usePayerText(storeDeed);
  return (
    <Box flow="column" width="fill" data-store-deed="" className="gap-3">
      <Box flow="row" width="fill" className="inline-flex items-center gap-2">
        <CoinBadge price={deedPriceOf(storeDeed)} />
        <Body>{payerText}</Body>
      </Box>
      <EstimateMark deed={storeDeed} />
      {storeDeed.examples && <ExamplesList examples={storeDeed.examples} />}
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
