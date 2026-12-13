import { useMemo } from "react";
import { Body, Box, Button, EmptyMessage, Icon, Modal } from "@levkobe/c7one-dev";
import { TreeView } from "@levkobe/c7one-dev/graph";
import { Plus } from "lucide-react";
import { usePublications, useStoreDeeds } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, deedPriceOf, rowById, storeFundingOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useNodeTone } from "../look/look";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import { useCatalogTreeActions, useCategoryLeafFilter } from "./catalogTreeActions";
import { CoinBadge } from "./CoinBadge";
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
  const { t } = useI18n();
  const categories = useRows("categories");
  const storeDeeds = useStoreDeeds(memberId);
  const publications = usePublications();
  const deedById = useMemo(() => rowById(storeDeeds), [storeDeeds]);

  const items = useMemo(() => {
    const leafOf = (deed: Deed): PricedLeaf => ({
      value: deed.id,
      label: deed.name,
      price: deedPriceOf(deed),
      status: publications.statusOf(deed),
      examples: deed.examples,
    });
    return catalogEntries(categories, "earn", storeDeeds, leafOf, t("category.uncategorized"));
  }, [categories, storeDeeds, publications, t]);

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
