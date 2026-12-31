import { useMemo, useState, type ReactNode } from "react";
import { Box, cn, FullscreenBox, FullscreenButton, useIsMobile } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import type { KingdomCommands } from "../commands/commands";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { KingdomLeaderboard } from "./KingdomLeaderboard";
import { KingdomStrategyDialog } from "./KingdomStrategyDialog";
import { isBuildingTool, KingdomToolbar, type KingdomTool } from "./KingdomToolbar";
import { MapPlaybackButtons } from "./MapPlaybackButtons";
import { useKingdomView } from "./useKingdomView";
import { useMapPlayback } from "./useMapPlayback";
import { useMarchStrategy } from "./useMarchStrategy";

const noDraftSquares: readonly number[] = [];

interface KingdomFieldProps {
  map: KingdomMap;
  lastSeenMap?: KingdomMap;
  pastMaps: (() => readonly KingdomMap[]) | undefined;
  memberId: string;
  commands: KingdomCommands;
  isPlayable: boolean;
  toolbarClock?: ReactNode;
  currentTime: () => Date;
  isFullscreen: boolean;
  onFullscreenChange: (isFullscreen: boolean) => void;
}

export function KingdomField({
  map,
  lastSeenMap,
  pastMaps,
  memberId,
  commands,
  isPlayable,
  toolbarClock,
  currentTime,
  isFullscreen,
  onFullscreenChange,
}: KingdomFieldProps) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const isStacked = isMobile && !isFullscreen;
  const fieldHeight = isStacked ? "content" : "fill";
  const leaveFullscreenButton = isFullscreen && (
    <FullscreenButton isFullscreen onFullscreenChange={onFullscreenChange} className="ml-auto" />
  );
  const marchStrategy = useMarchStrategy(map, memberId);
  const [tool, setTool] = useState<KingdomTool>("targets");
  const [draftSquares, setDraftSquares] = useState<readonly number[]>(noDraftSquares);
  const lastSeenView = useKingdomView(lastSeenMap, memberId);
  const needsHome = map.needsHome(memberId);
  const { chosenCoin, troop, plan, strategy, priorities, isChanged: isStrategyChanged } = marchStrategy;
  const hasDraft = draftSquares.length > 0;
  const isBuilding = isBuildingTool(tool);
  const canMarch = hasDraft || (plan !== undefined && plan.targets.length > 0);
  const hasUnsentOrder = !isBuilding && canMarch && (hasDraft || isStrategyChanged);
  const unsentOrder = useMemo(
    () => (hasUnsentOrder ? { troop, targets: draftSquares, strategy, priorities } : undefined),
    [hasUnsentOrder, troop, draftSquares, strategy, priorities],
  );
  const playback = useMapPlayback({ map, pastMaps, memberId, unsentOrder, currentTime });
  const isReplaying = playback.kind === "replay";
  const shownMap = playback.shownMap ?? map;
  const draft = useMemo(
    () => ({ troop: isBuilding ? undefined : troop, squares: isReplaying ? noDraftSquares : draftSquares }),
    [isBuilding, isReplaying, troop, draftSquares],
  );
  const view = useKingdomView(shownMap, memberId, draft);

  const clearDraft = () => setDraftSquares(noDraftSquares);
  const addDraftSquares = (squares: readonly number[]) => setDraftSquares((drafts) => [...drafts, ...squares]);
  const toggleWarriorsOn = (square: number) => {
    const soldier = shownMap.soldierOn(square);
    if (soldier?.memberId === memberId) marchStrategy.toggleCoin(soldier.coin);
  };
  const onStroke = (squares: readonly number[]) => {
    if (isReplaying) return playback.stop();
    if (!isPlayable) return;
    if (needsHome) commands.settleHome(squares[0]);
    else if (tool === "warriors") toggleWarriorsOn(squares[0]);
    else addDraftSquares(squares);
  };
  const selectTool = (nextTool: KingdomTool) => {
    setTool(nextTool);
    if (!isBuilding && !isBuildingTool(nextTool)) return;
    clearDraft();
    playback.stop();
  };
  const march = () => {
    if (commands.march({ troop, targets: draftSquares, strategy, priorities })) clearDraft();
  };
  const hold = () => {
    if (commands.hold({ troop, strategy, priorities })) clearDraft();
  };
  const build = () => {
    if (isBuildingTool(tool) && commands.build(draftSquares, tool)) clearDraft();
  };

  const playbackButtons = (
    <MapPlaybackButtons
      playingKind={playback.kind}
      hoursFromNow={playback.hoursFromNow}
      isAvailableByKind={{ replay: pastMaps !== undefined, preview: isPlayable && !isBuilding && map.squaresOf(memberId).length > 0 }}
      onToggle={playback.toggle}
    />
  );

  return (
    <FullscreenBox isFullscreen={isFullscreen} onFullscreenChange={onFullscreenChange} flow="column" width="fill" height={fieldHeight}>
      {!isPlayable && (pastMaps || isFullscreen) && (
        <Box flow="row" width="fill" className="c7-align px-4 py-2 sm:px-6">
          {pastMaps && playbackButtons}
          {leaveFullscreenButton}
        </Box>
      )}
      {isPlayable && (
        <KingdomToolbar
          needsHome={needsHome}
          hasLostHome={needsHome && map.homeOf(memberId) !== undefined}
          tool={tool}
          hasDraft={hasDraft}
          canMarch={canMarch}
          canRejoinTheRest={chosenCoin !== undefined && plan !== undefined}
          onToolSelect={selectTool}
          onRandomHome={() => commands.settleHome()}
          onMarch={march}
          onHold={hold}
          onRejoinTheRest={() => chosenCoin && commands.rejoinTheRest(chosenCoin)}
          onBuild={build}
          onClearDraft={clearDraft}
          clock={toolbarClock}
          leaveFullscreenButton={leaveFullscreenButton}
          strategyButton={
            <KingdomStrategyDialog
              disabled={isBuilding}
              strategy={strategy}
              onStrategyChange={marchStrategy.changeStrategy}
              priorities={priorities}
              onPrioritiesChange={marchStrategy.changePriorities}
            />
          }
          playbackButtons={playbackButtons}
        />
      )}
      <Box flow={isStacked ? "column" : "row"} width="fill" height={fieldHeight}>
        <CellGrid
          columns={map.board.side}
          items={view.items}
          pieces={view.pieces}
          animateFrom={lastSeenView}
          maxChangeSeconds={playback.maxChangeSeconds}
          onStroke={onStroke}
          height={fieldHeight}
          aria-label={t("kingdom.map")}
          className={cn("p-4", isMobile && "p-2", isStacked && "aspect-square shrink-0")}
        />
        {!isFullscreen && <KingdomLeaderboard map={map} />}
      </Box>
    </FullscreenBox>
  );
}
