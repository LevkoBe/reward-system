import { useMemo } from "react";
import { EmptyMessage, type Entries } from "@levkobe/c7one-dev";
import { TreeView, type TreeLayout } from "@levkobe/c7one-dev/graph";
import { useEarnCommands } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, type CatalogLeaf } from "../derived/derived";
import type { DeedKind } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { titledTreeNodes } from "./titledTreeNodes";
import { useMemberEarnings } from "./useMemberEarnings";

interface DeedTreeProps {
  memberId: string;
  kind: DeedKind;
  layout: TreeLayout;
  showsDone?: boolean;
}

export function DeedTree({ memberId, kind, layout, showsDone = false }: DeedTreeProps) {
  const { t, tn } = useI18n();
  const categories = useRows("categories");
  const { visible, deedById, metricsOf } = useMemberEarnings(memberId);
  const { claim } = useEarnCommands();

  const items = useMemo(() => {
    const leafOf = (deed: Deed): CatalogLeaf => ({
      value: deed.id,
      label: deed.name,
      title: tn("earn.completions", metricsOf(deed).completions),
    });
    const open = catalogEntries(categories, "earn", visible.open.filter((deed) => deed.kind === kind), leafOf);
    const done = visible.done.filter((deed) => deed.kind === kind);
    const doneGroup = showsDone && done.length > 0 ? [{ label: t("earn.done"), items: done.map(leafOf) }] : [];
    return [...open, ...doneGroup] as Entries<CatalogLeaf>;
  }, [categories, visible, kind, showsDone, metricsOf, t, tn]);

  const doneIds = new Set(visible.done.map((deed) => deed.id));
  if (items.length === 0) return <EmptyMessage message={t("earn.nothingToClaim")} />;
  return (
    <TreeView<CatalogLeaf>
      items={items}
      layout={layout}
      leafAction="step"
      metrics={(leaf) => metricsOf(deedById.get(leaf.value)!)}
      onStep={(leaf, delta) => {
        const deed = deedById.get(leaf.value);
        if (deed && !doneIds.has(deed.id)) claim(memberId, deed, delta);
      }}
      storageKey={`reward-system:tree:${kind}`}
      slots={titledTreeNodes}
    />
  );
}
