import { useCallback, useMemo } from "react";
import { EmptyMessage, type Entries } from "@levkobe/c7one-dev";
import {
  TreeView,
  type TreeItem,
  type TreeLayout,
  type TreeMetrics,
  type TreeViewSlots,
} from "@levkobe/c7one-dev/graph";
import { useEarnCommands, useMemberAchievements, usePublications } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, isEditableBy, isUnderAnyPickedCategory, kindOf, targetIdOf } from "../derived/derived";
import type { DeedKind, EarnMode } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { achievementBadgeOf } from "./achievementBadge";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import { useCatalogTreeActions } from "./catalogTreeActions";
import { DeedTreeAmount } from "./DeedTreeAmount";
import { deedRimMarkers, type DeedLeaf } from "./deedRimMarkers";
import { TitledCircle, TitledRow } from "./titledTreeNodes";
import { useNodeShade } from "../look/look";
import { useMemberEarnings } from "./useMemberEarnings";

interface DeedTreeProps {
  memberId: string;
  mode: EarnMode;
  kinds: readonly DeedKind[];
  categoryIds: readonly string[];
  layout: TreeLayout;
  onOpen: (deed: Deed) => void;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

const deedTreeNodes: Partial<TreeViewSlots<DeedLeaf>> = {
  circle: TitledCircle,
  row: TitledRow,
  amount: DeedTreeAmount,
};

function progressToGoal({ value, goal }: TreeMetrics): number {
  return goal ? value / goal : 0;
}

export function DeedTree({
  memberId,
  mode,
  kinds,
  categoryIds,
  layout,
  onOpen,
  onCategoryEdit,
}: DeedTreeProps) {
  const { t, tn } = useI18n();
  const categories = useRows("categories");
  const { records, visible, deedById, metricsOf, levelOfCompletions } = useMemberEarnings(memberId, mode);
  const doneIds = useMemo(() => new Set(visible.done.map((deed) => deed.id)), [visible]);
  const achievements = useMemberAchievements(memberId);
  const { claim } = useEarnCommands();
  const publications = usePublications();

  const rolledDeedId = records.liveRoll(memberId)?.deedId;

  const items = useMemo(() => {
    const leafOf = (deed: Deed): DeedLeaf => {
      const { completions } = metricsOf(deed);
      return {
        value: deed.id,
        label: deed.name,
        title: tn("earn.completions", completions),
        coin: deed.coin,
        status: publications.statusOf(deed),
        level: levelOfCompletions(completions),
        isSoldOut: !records.hasRoomFor(deed),
        isFinished: doneIds.has(deed.id),
        isRolled: targetIdOf(deed) === rolledDeedId,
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
    levelOfCompletions,
    records,
    publications,
    rolledDeedId,
    tn,
  ]);

  const isShown = useCallback(
    (item: TreeItem<DeedLeaf>) => {
      if ("items" in item) return true;
      const deed = deedById.get(item.value);
      if (!deed) return false;
      const isOfKind = kinds.length === 0 || kinds.includes(kindOf(deed));
      return (
        isOfKind &&
        isUnderAnyPickedCategory(deed.categoryId, categoryIds, categories)
      );
    },
    [deedById, kinds, categoryIds, categories],
  );

  const nodeShade = useNodeShade(deedById);
  const treeActions = useCatalogTreeActions<Deed>({
    rowById: deedById,
    step: (deed, delta) => claim(memberId, deed, delta),
    open: onOpen,
    canEdit: (deed) => isEditableBy(deed, memberId),
    labels: { stepUp: t("plan.claimOnce"), stepDown: t("plan.unclaimOnce"), edit: t("item.edit.deeds") },
    onCategoryEdit,
  });

  if (items.length === 0)
    return <EmptyMessage message={t("earn.nothingToClaim")} />;
  return (
    <TreeView<DeedLeaf>
      items={items}
      filter={isShown}
      layout={layout}
      leafAction="step"
      canSwitchLeafAction
      metrics={(leaf) => metricsOf(deedById.get(leaf.value)!)}
      rimMarkers={deedRimMarkers}
      nodeBackground={nodeShade}
      progress={progressToGoal}
      {...treeActions}
      storageKey={`reward-system:tree:${layout}:${memberId}`}
      slots={deedTreeNodes}
    />
  );
}
