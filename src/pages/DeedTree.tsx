import { useCallback, useMemo } from "react";
import { levelOf } from "@levkobe/c7one-dev/progression";
import { EmptyMessage, type Entries } from "@levkobe/c7one-dev";
import {
  TreeView,
  type TreeItem,
  type TreeLayout,
  type TreeMetrics,
  type TreeViewSlots,
} from "@levkobe/c7one-dev/graph";
import { useEarnCommands, useMemberAchievements } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, isUnderCategory, kindOf } from "../derived/derived";
import type { DeedKind, EarnMode } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { achievementBadgeOf } from "./achievementBadge";
import { anyValue, type AnyValue } from "./anyValue";
import { deedRimMarkers, type DeedLeaf } from "./deedRimMarkers";
import { TitledCircle, TitledRow } from "./titledTreeNodes";
import { useNodeShade } from "../look/look";
import { useMemberEarnings } from "./useMemberEarnings";

interface DeedTreeProps {
  memberId: string;
  mode: EarnMode;
  kind: DeedKind | AnyValue;
  categoryId: string;
  layout: TreeLayout;
  onOpen?: (deed: Deed) => void;
}

const deedTreeNodes: Partial<TreeViewSlots<DeedLeaf>> = {
  circle: TitledCircle,
  row: TitledRow,
};

function progressToGoal({ value, goal }: TreeMetrics): number {
  return goal ? value / goal : 0;
}

export function DeedTree({
  memberId,
  mode,
  kind,
  categoryId,
  layout,
  onOpen,
}: DeedTreeProps) {
  const { t, tn } = useI18n();
  const categories = useRows("categories");
  const [settings] = useRows("settings");
  const levelScale = settings?.levelScale ?? "fibonacci";
  const { records, visible, deedById, metricsOf } = useMemberEarnings(memberId, mode);
  const doneIds = useMemo(() => new Set(visible.done.map((deed) => deed.id)), [visible]);
  const achievements = useMemberAchievements(memberId);
  const { claim } = useEarnCommands();

  const items = useMemo(() => {
    const leafOf = (deed: Deed): DeedLeaf => {
      const { completions } = metricsOf(deed);
      return {
        value: deed.id,
        label: deed.name,
        title: tn("earn.completions", completions),
        level: levelOf(completions, levelScale).level,
        isSoldOut: !records.hasRoomFor(deed),
        isFinished: doneIds.has(deed.id),
        badges: achievements
          .linkedTo(deed)
          .map((achievement) =>
            achievementBadgeOf(
              achievement,
              achievements.progressFor(achievement, deed)!,
            ),
          ),
      };
    };
    const shownDeeds = [...visible.open, ...visible.done];
    return catalogEntries(categories, "earn", shownDeeds, leafOf) as Entries<DeedLeaf>;
  }, [
    categories,
    visible,
    doneIds,
    metricsOf,
    achievements,
    levelScale,
    records,
    tn,
  ]);

  const isShown = useCallback(
    (item: TreeItem<DeedLeaf>) => {
      if ("items" in item) return true;
      const deed = deedById.get(item.value);
      if (!deed) return false;
      const isOfKind = kind === anyValue || kindOf(deed) === kind;
      return (
        isOfKind &&
        (categoryId === anyValue ||
          isUnderCategory(deed.categoryId, categoryId, categories))
      );
    },
    [deedById, kind, categoryId, categories],
  );

  const nodeShade = useNodeShade(deedById);

  if (items.length === 0)
    return <EmptyMessage message={t("earn.nothingToClaim")} />;
  return (
    <TreeView<DeedLeaf>
      items={items}
      filter={isShown}
      layout={layout}
      leafAction="step"
      metrics={(leaf) => metricsOf(deedById.get(leaf.value)!)}
      rimMarkers={deedRimMarkers}
      nodeBackground={nodeShade}
      progress={progressToGoal}
      onStep={(leaf, delta) => {
        const deed = deedById.get(leaf.value);
        if (deed) claim(memberId, deed, delta);
      }}
      nodeMenu={(item) => {
        const deed = "items" in item ? undefined : deedById.get(item.value);
        return deed && onOpen ? [{ label: t("item.edit.deeds"), onSelect: () => onOpen(deed) }] : [];
      }}
      storageKey={`reward-system:tree:${layout}:${memberId}`}
      slots={deedTreeNodes}
    />
  );
}
