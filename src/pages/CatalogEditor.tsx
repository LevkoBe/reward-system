import { useMemo, useState } from "react";
import { Archive } from "lucide-react";
import { Box, Modal, Surface, type Entries } from "@levkobe/c7one-dev";
import { DragArea, Draggable, DropZone } from "@levkobe/c7one-dev/dnd";
import {
  TreeNodeRow,
  TreeView,
  type TreeItem,
  type TreeNodeProps,
} from "@levkobe/c7one-dev/graph";
import { useCatalogDrop } from "../commands/commands";
import { NewRecordForm, useRows } from "../data/data";
import {
  catalogEntries,
  deedPriceOf,
  isPublic,
  nextOrder,
  publicOwnership,
  rewardPriceOf,
  type CatalogLeaf,
  type CatalogNode,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { copperValueOfPrice, type Side } from "../rules/rules";
import {
  categoryFields,
  itemTableBySide,
  deedFields,
  rewardFields,
  type CatalogTable,
} from "./catalogFields";
import { CatalogRowDialog } from "./CatalogRowDialog";
import { TreeCoinAmount } from "./TreeCoinAmount";

interface CatalogRow {
  id: string;
  name: string;
  categoryId?: string;
  archived: boolean;
  order: number;
}

interface SelectedRow {
  table: CatalogTable;
  id: string;
}

function useSideRows(side: Side): {
  rows: readonly CatalogRow[];
  amountById: Map<string, number>;
} {
  const deedRows = useRows("deeds");
  const rewardRows = useRows("rewards");
  return useMemo(() => {
    const deeds = deedRows.filter(isPublic);
    const rewards = rewardRows.filter(isPublic);
    if (side === "earn")
      return {
        rows: deeds,
        amountById: new Map(deeds.map((deed) => [deed.id, copperValueOfPrice(deedPriceOf(deed))])),
      };
    return {
      rows: rewards,
      amountById: new Map(rewards.map((reward) => [reward.id, copperValueOfPrice(rewardPriceOf(reward))])),
    };
  }, [side, deedRows, rewardRows]);
}

function leafOf(row: CatalogRow): CatalogLeaf {
  return { value: row.id, label: row.name };
}

function NewItemForm({ side, order }: { side: Side; order: number }) {
  return side === "earn" ? (
    <NewRecordForm
      table="deeds"
      fields={deedFields}
      defaults={{ order, archived: false, ...publicOwnership }}
    />
  ) : (
    <NewRecordForm
      table="rewards"
      fields={rewardFields}
      defaults={{ order, archived: false, ...publicOwnership }}
    />
  );
}

function DraggableCatalogRow(props: TreeNodeProps<CatalogLeaf>) {
  const id = "value" in props.item ? props.item.value : undefined;
  if (typeof id !== "string") return <TreeNodeRow {...props} />;
  const node: CatalogNode = { kind: props.isBranch ? "category" : "item", id };
  return (
    <DropZone id={`drop:${id}`} data={node} width="fill">
      <Draggable id={id} data={node} width="fill">
        <TreeNodeRow {...props} />
      </Draggable>
    </DropZone>
  );
}

const draggableRows = { row: DraggableCatalogRow, amount: TreeCoinAmount };

function categoryIdOf(item: TreeItem<CatalogLeaf>): string | undefined {
  return "items" in item && "value" in item && typeof item.value === "string"
    ? item.value
    : undefined;
}

interface NewSubcategoryDialogProps {
  side: Side;
  parentId: string | undefined;
  onClose: () => void;
}

function NewSubcategoryDialog({
  side,
  parentId,
  onClose,
}: NewSubcategoryDialogProps) {
  const { t } = useI18n();
  const categories = useRows("categories");
  return (
    <Modal
      open={parentId !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t("catalog.addSubcategory")}
    >
      <NewRecordForm
        table="categories"
        fields={categoryFields}
        defaults={{ side, parentId, order: nextOrder(categories) }}
        onSaved={onClose}
      />
    </Modal>
  );
}

export function CatalogEditor({ side }: { side: Side }) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const { rows, amountById } = useSideRows(side);
  const [selectedRow, setSelectedRow] = useState<SelectedRow>();
  const [newSubcategoryParentId, setNewSubcategoryParentId] =
    useState<string>();
  const itemTable = itemTableBySide[side];
  const dropOnCatalogRow = useCatalogDrop(itemTable);

  const items = useMemo(() => {
    const active = rows.filter((row) => !row.archived);
    const archived = rows.filter((row) => row.archived);
    const branches = catalogEntries(categories, side, active, leafOf, "show");
    const archivedBranch = {
      label: t("catalog.archived"),
      icon: Archive,
      items: archived.map(leafOf),
    };
    return archived.length > 0 ? [...branches, archivedBranch] : branches;
  }, [categories, rows, side, t]);

  const openNodeEditor = (item: TreeItem<CatalogLeaf>) => {
    const categoryId = categoryIdOf(item);
    if (!("items" in item))
      setSelectedRow({ table: itemTable, id: item.value });
    else if (categoryId) setSelectedRow({ table: "categories", id: categoryId });
  };

  const categoryMenu = (item: TreeItem<CatalogLeaf>): Entries => {
    const categoryId = categoryIdOf(item);
    if (!categoryId) return [];
    return [
      {
        label: t("catalog.addSubcategory"),
        onSelect: () => setNewSubcategoryParentId(categoryId),
      },
    ];
  };

  return (
    <Box flow="column" width="fill" className="gap-4">
      <Surface elevated width="fill" height="28rem">
        <DragArea onDrop={dropOnCatalogRow}>
          <TreeView<CatalogLeaf>
            items={items}
            layout="outline"
            leafAction="select"
            branchAction="select"
            metrics={(leaf) => ({
              value: amountById.get(leaf.value) ?? 0,
              pending: 0,
            })}
            onSelect={openNodeEditor}
            nodeMenu={categoryMenu}
            slots={draggableRows}
            storageKey={`reward-system:tree:catalog-${side}`}
          />
        </DragArea>
      </Surface>
      <Box flow="row" width="fill" className="flex-wrap items-start gap-4">
        <Surface
          elevated
          width="fill<28rem"
          title={t(`catalog.new.${itemTable}`)}
        >
          <NewItemForm side={side} order={nextOrder(rows)} />
        </Surface>
        <Surface
          elevated
          width="fill<28rem"
          title={t("catalog.new.categories")}
        >
          <NewRecordForm
            table="categories"
            fields={categoryFields}
            defaults={{ side, order: nextOrder(categories) }}
          />
        </Surface>
      </Box>
      <CatalogRowDialog
        selectedRow={selectedRow}
        onClose={() => setSelectedRow(undefined)}
      />
      <NewSubcategoryDialog
        side={side}
        parentId={newSubcategoryParentId}
        onClose={() => setNewSubcategoryParentId(undefined)}
      />
    </Box>
  );
}
