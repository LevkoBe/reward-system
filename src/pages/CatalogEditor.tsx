import { useMemo, useState } from "react";
import { Archive } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import { DragArea, Draggable, DropZone } from "@levkobe/c7one-dev/dnd";
import {
  TreeNodeRow,
  TreeView,
  type TreeItem,
  type TreeNodeProps,
} from "@levkobe/c7one-dev/graph";
import { now, useCatalogDrop } from "../commands/commands";
import { NewRecordForm, useRows, type Deed, type Reward } from "../data/data";
import {
  catalogEntries,
  deedPriceOf,
  emptyCategoryFilterOf,
  isPublic,
  nextOrder,
  bankStoreOwnership,
  publicOwnership,
  rewardPriceOf,
  rowById,
  categoryIdOf,
  type CatalogLeaf,
  type CatalogNode,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { copperValueOfPrice, newDeedDefaults, type Side } from "../rules/rules";
import {
  itemTableBySide,
  rewardFields,
  useDeedFields,
  type CatalogItemTable,
} from "./catalogFields";
import { CatalogRowDialog } from "./CatalogRowDialog";
import { useCatalogTreeActions } from "./catalogTreeActions";
import { NewCategoryForm } from "./CategoryEditorDialog";
import { TreeCoinAmount } from "./TreeCoinAmount";
import { useCatalogEditing } from "./useCatalogEditing";

type CatalogRow = Deed | Reward;

interface SelectedRow {
  table: CatalogItemTable;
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
  const deedFields = useDeedFields("store");
  return side === "earn" ? (
    <NewRecordForm
      table="deeds"
      fields={deedFields}
      defaults={{ order, archived: false, createdAt: now(), ...newDeedDefaults, ...bankStoreOwnership }}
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
  const id = "items" in props.item ? categoryIdOf(props.item) : props.item.value;
  if (!id) return <TreeNodeRow {...props} />;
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

export function CatalogEditor({ side }: { side: Side }) {
  const { t } = useI18n();
  const viewerId = useCurrentMember()?.id ?? "";
  const categories = useRows("categories");
  const { rows, amountById } = useSideRows(side);
  const [selectedRow, setSelectedRow] = useState<SelectedRow>();
  const itemTable = itemTableBySide[side];
  const dropOnCatalogRow = useCatalogDrop(itemTable);
  const catalogRowById = useMemo(() => rowById(rows), [rows]);
  const { nodeActions, editorDialogs } = useCatalogEditing(side);
  const { nodeMenu } = useCatalogTreeActions<CatalogRow>({
    rowById: catalogRowById,
    open: (row) => setSelectedRow({ table: itemTable, id: row.id }),
    nodeActions,
  });

  const items = useMemo(() => {
    const active = rows.filter((row) => !row.archived);
    const archived = rows.filter((row) => row.archived);
    const branches = catalogEntries(categories, side, active, leafOf, t("category.uncategorized"), emptyCategoryFilterOf("show", viewerId));
    const archivedBranch = {
      label: t("catalog.archived"),
      icon: Archive,
      items: archived.map(leafOf),
    };
    return archived.length > 0 ? [...branches, archivedBranch] : branches;
  }, [categories, rows, side, t, viewerId]);

  const openNodeEditor = (item: TreeItem<CatalogLeaf>) => {
    const categoryId = categoryIdOf(item);
    if (!("items" in item))
      setSelectedRow({ table: itemTable, id: item.value });
    else if (categoryId) nodeActions.editCategory({ purpose: "edit", id: categoryId });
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
            metrics={(leaf) => ({ price: amountById.get(leaf.value) ?? 0 })}
            amounts={[{ name: "price", label: t("inbox.price") }]}
            onSelect={openNodeEditor}
            nodeMenu={nodeMenu}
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
          <NewCategoryForm side={side} />
        </Surface>
      </Box>
      <CatalogRowDialog
        selectedRow={selectedRow}
        onClose={() => setSelectedRow(undefined)}
      />
      {editorDialogs}
    </Box>
  );
}
