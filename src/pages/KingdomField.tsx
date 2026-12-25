import { useMemo, useState } from "react";
import { Box, useIsMobile } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import type { KingdomCommands } from "../commands/commands";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { KingdomLeaderboard } from "./KingdomLeaderboard";
import { KingdomStrategyDialog } from "./KingdomStrategyDialog";
import { KingdomToolbar, type KingdomTool } from "./KingdomToolbar";
import { MarchPreviewButton } from "./MarchPreviewButton";
import { useKingdomView } from "./useKingdomView";
import { useMarchPreview } from "./useMarchPreview";
import { useMarchStrategy } from "./useMarchStrategy";

const noDraftSquares: readonly number[] = [];
const maxPreviewChangeSeconds = 0.8;

interface KingdomFieldProps {
  map: KingdomMap;
  lastSeenMap?: KingdomMap;
  memberId: string;
  commands: KingdomCommands;
  isPlayable: boolean;
  currentTime: () => Date;
}

export function KingdomField({ map, lastSeenMap, memberId, commands, isPlayable, currentTime }: KingdomFieldProps) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const marchStrategy = useMarchStrategy(map, memberId);
  const [tool, setTool] = useState<KingdomTool>("targets");
  const [draftSquares, setDraftSquares] = useState<readonly number[]>(noDraftSquares);
  const lastSeenView = useKingdomView(lastSeenMap, memberId);
  const needsHome = map.needsHome(memberId);
  const { audience, strategy, isChanged: isStrategyChanged } = marchStrategy;
  const plannedTargets = map.planByAudienceOf(memberId).get(audience)?.targets ?? [];
  const hasDraft = draftSquares.length > 0;
  const canMarch = hasDraft || plannedTargets.length > 0;
  const hasUnsentOrder = tool === "targets" && (hasDraft || (canMarch && isStrategyChanged));
  const unsentOrder = useMemo(
    () => (hasUnsentOrder ? { audience, targets: draftSquares, strategy } : undefined),
    [hasUnsentOrder, audience, draftSquares, strategy],
  );
  const preview = useMarchPreview(map, memberId, unsentOrder, currentTime);
  const view = useKingdomView(preview.shownMap ?? map, memberId, draftSquares);

  const clearDraft = () => setDraftSquares(noDraftSquares);
  const onStroke = (squares: readonly number[]) => {
    if (!isPlayable) return;
    if (needsHome) commands.settleHome(squares[0]);
    else setDraftSquares((drafts) => [...new Set([...drafts, ...squares])]);
  };
  const selectTool = (nextTool: KingdomTool) => {
    setTool(nextTool);
    clearDraft();
    preview.stop();
  };
  const march = () => {
    if (commands.march({ audience, targets: draftSquares, strategy })) clearDraft();
  };
  const build = () => {
    if (tool !== "targets" && commands.build(draftSquares, tool)) clearDraft();
  };

  return (
    <Box flow="column" width="fill" height="fill">
      {isPlayable && (
        <KingdomToolbar
          needsHome={needsHome}
          hasLostHome={needsHome && map.homeOf(memberId) !== undefined}
          tool={tool}
          hasDraft={hasDraft}
          canMarch={canMarch}
          onToolSelect={selectTool}
          onRandomHome={() => commands.settleHome()}
          onMarch={march}
          onHold={() => commands.hold({ audience, strategy })}
          onBuild={build}
          onClearDraft={clearDraft}
          strategyButton={
            <KingdomStrategyDialog
              audience={audience}
              strategy={strategy}
              onAudienceSelect={marchStrategy.selectAudience}
              onStrategyChange={marchStrategy.changeStrategy}
            />
          }
          previewButton={
            <MarchPreviewButton hour={preview.hour} disabled={map.squaresOf(memberId).length === 0} onToggle={preview.toggle} />
          }
        />
      )}
      <Box flow={isMobile ? "column" : "row"} width="fill" height="fill">
        <CellGrid
          columns={map.board.side}
          items={view.items}
          pieces={view.pieces}
          animateFrom={lastSeenView}
          maxChangeSeconds={preview.shownMap && maxPreviewChangeSeconds}
          onStroke={onStroke}
          aria-label={t("kingdom.map")}
          className="p-2 sm:p-4"
        />
        <KingdomLeaderboard map={map} />
      </Box>
    </Box>
  );
}
