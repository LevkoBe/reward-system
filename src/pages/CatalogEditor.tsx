import { useMemo, useState } from "react";
import { Archive } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import { TreeView, type TreeItem } from "@levkobe/c7one-dev/graph";
import { NewRecordForm, useRows } from "../data/data";
import { catalogEntries, type CatalogLeaf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import { categoryFields, deedFields, itemTableBySide, rewardFields, type CatalogTable } from "./catalogFields";
import { CatalogRowDialog } from "./CatalogRowDialog";

interface CatalogRow {
  id: string;
  name: string;
  categoryId: string;
  archived: boolean;
}

interface SelectedRow {
  table: CatalogTable;
  id: string;
}

function useSideRows(side: Side): { rows: readonly CatalogRow[]; amountOf: (id: string) => number } {
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  if (side === "earn") return { rows: deeds, amountOf: (id) => deeds.find((deed) => deed.id === id)?.bills ?? 0 };
  return { rows: rewards, amountOf: (id) => rewards.find((reward) => reward.id === id)?.cost ?? 0 };
}

function leafOf(row: CatalogRow): CatalogLeaf {
  return { value: row.id, label: row.name };
}

function NewItemForm({ side }: { side: Side }) {
  return side === "earn" ? (
    <NewRecordForm table="deeds" fields={deedFields} defaults={{ archived: false }} />
  ) : (
    <NewRecordForm table="rewards" fields={rewardFields} defaults={{ archived: false, oneOff: false }} />
  );
}

export function CatalogEditor({ side }: { side: Side }) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const { rows, amountOf } = useSideRows(side);
  const [selectedRow, setSelectedRow] = useState<SelectedRow>();
  const itemTable = itemTableBySide[side];

  const items = useMemo(() => {
    const active = rows.filter((row) => !row.archived);
    const archived = rows.filter((row) => row.archived);
    const branches = catalogEntries(categories, side, active, leafOf, "show");
    const archivedBranch = { label: t("catalog.archived"), icon: Archive, items: archived.map(leafOf) };
    return archived.length > 0 ? [...branches, archivedBranch] : branches;
  }, [categories, rows, side, t]);

  const openNodeEditor = (item: TreeItem<CatalogLeaf>) => {
    if (!("items" in item)) setSelectedRow({ table: itemTable, id: item.value });
    else if ("value" in item && typeof item.value === "string") setSelectedRow({ table: "categories", id: item.value });
  };

  return (
    <Box flow="column" width="fill" className="gap-4">
      <Surface elevated width="fill" height="28rem">
        <TreeView<CatalogLeaf>
          items={items}
          layout="outline"
          leafAction="select"
          metrics={(leaf) => ({ value: amountOf(leaf.value), pending: 0 })}
          onSelect={openNodeEditor}
          storageKey={`reward-system:tree:catalog-${side}`}
        />
      </Surface>
      <Box flow="row" width="fill" className="flex-wrap items-start gap-4">
        <Surface elevated width="fill<28rem" title={t(`catalog.new.${itemTable}`)}>
          <NewItemForm side={side} />
        </Surface>
        <Surface elevated width="fill<28rem" title={t("catalog.new.categories")}>
          <NewRecordForm table="categories" fields={categoryFields} defaults={{ side }} />
        </Surface>
      </Box>
      <CatalogRowDialog selectedRow={selectedRow} onClose={() => setSelectedRow(undefined)} />
    </Box>
  );
}
