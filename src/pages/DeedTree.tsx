import { useCallback, useMemo } from "react";
import { Check } from "lucide-react";
import { EmptyMessage, type Entries } from "@levkobe/c7one-dev";
import { TreeView, type TreeLayout } from "@levkobe/c7one-dev/graph";
import { useEarnCommands, useMemberAchievements, usePublications } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { catalogEntries, deedPriceOf, draftDeedFieldsFor, emptyCategoryFilterOf, kindOf } from "../derived/derived";
import type { DeedKind, EarnMode } from "../rules/rules";
import { useI18n } from "../i18n/i18n";
import { achievementBadgeOf } from "./achievementBadge";
import { useCatalogLeafFilter, useCatalogTreeActions, useCatalogTreeAmounts, type CatalogNodeActions } from "./catalogTreeActions";
import type { CatalogView } from "./catalogView";
import { deedRimMarkers, type DeedLeaf } from "./deedRimMarkers";
import { titledTreeNodes } from "./titledTreeNodes";
import { useNodeTone } from "../look/look";
import { useCatalogMoving } from "./useCatalogMoving";
import { useDeedProgress, useDeedTreeClipboard } from "./deedClipboard";
import { useCurrentStreakOf, useMemberEarnings } from "./useMemberEarnings";

interface DeedTreeProps {
  memberId: string;
  mode: EarnMode;
  kinds: readonly DeedKind[];
  view: CatalogView;
  layout: TreeLayout;
  onOpen: (deed: Deed) => void;
  nodeActions: CatalogNodeActions;
}

export function DeedTree({
  memberId,
  mode,
  kinds,
  view,
  layout,
  onOpen,
  nodeActions,
}: DeedTreeProps) {
  const { t, tn } = useI18n();
  const categories = useRows("categories");
  const earnings = useMemberEarnings(memberId, mode);
  const { records, visible, deedById, metricsOf, levelOfCompletions } = earnings;
  const currentStreakOf = useCurrentStreakOf(memberId);
  const doneIds = useMemo(() => new Set(visible.done.map((deed) => deed.id)), [visible]);
  const achievements = useMemberAchievements(memberId);
  const { claim } = useEarnCommands();
  const publications = usePublications();
  const clipboard = useDeedTreeClipboard(deedById, draftDeedFieldsFor(memberId), useDeedProgress(memberId, earnings));
  const moving = useCatalogMoving("deeds", deedById);
  const shownDeeds = useMemo(() => [...visible.open, ...visible.done], [visible]);

  const rolledDeedId = records.liveRoll(memberId)?.deedId;

  const items = useMemo(() => {
    const leafOf = (deed: Deed): DeedLeaf => {
      const { completions } = metricsOf(deed);
      return {
        value: deed.id,
        label: deed.name,
        examples: deed.examples,
        steps: deed.steps,
        isStarred: deed.starred === true,
        streak: currentStreakOf(deed),
        title: tn("earn.completions", completions),
        price: deedPriceOf(deed),
        payment: publications.deedPaymentOf(deed),
        level: levelOfCompletions(completions),
        isFinished: doneIds.has(deed.id),
        isRolled: deed.id === rolledDeedId,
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
    return catalogEntries(categories, "earn", shownDeeds, leafOf, t("category.uncategorized"), emptyCategoryFilterOf("show", memberId)) as Entries<DeedLeaf>;
  }, [
    categories,
    shownDeeds,
    doneIds,
    metricsOf,
    achievements,
    levelOfCompletions,
    currentStreakOf,
    publications,
    rolledDeedId,
    memberId,
    t,
    tn,
  ]);

  const isOfPickedKind = useCallback(
    (deed: Deed) => kinds.length === 0 || kinds.includes(kindOf(deed)),
    [kinds],
  );
  const isShown = useCatalogLeafFilter(deedById, view, "earn", isOfPickedKind);

  const nodeTone = useNodeTone(deedById, view.colorBy);
  const amounts = useCatalogTreeAmounts("done", t("earn.done"), Check);
  const treeActions = useCatalogTreeActions<Deed>({
    rowById: deedById,
    open: onOpen,
    step: {
      apply: (deed, delta) => claim(memberId, deed, delta),
      upLabel: t("plan.claimOnce"),
      downLabel: t("plan.unclaimOnce"),
    },
    edit: { label: t("item.edit.deeds") },
    nodeActions,
  });

  if (shownDeeds.length === 0)
    return <EmptyMessage message={t("earn.nothingToClaim")} />;
  return (
    <TreeView<DeedLeaf>
      items={items}
      filter={isShown}
      layout={layout}
      leafAction="step"
      canSwitchLeafAction
      metrics={(leaf) => metricsOf(deedById.get(leaf.value)!)}
      amounts={amounts}
      rimMarkers={deedRimMarkers}
      nodeTone={nodeTone}
      {...treeActions}
      {...clipboard}
      {...moving}
      storageKey={`reward-system:tree:${layout}:${memberId}`}
      slots={titledTreeNodes}
    />
  );
}
