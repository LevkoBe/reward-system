import { useMemo, useState } from "react";
import { Box, useIsMobile } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import type { KingdomCommands } from "../commands/commands";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind } from "../rules/rules";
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
  const { coin, plan, strategy, isChanged: isStrategyChanged } = marchStrategy;
  const hasDraft = draftSquares.length > 0;
  const canMarch = coin !== undefined && (hasDraft || (plan !== undefined && plan.targets.length > 0));
  const hasUnsentOrder = tool === "targets" && canMarch && (hasDraft || isStrategyChanged);
  const unsentOrder = useMemo(
    () => (hasUnsentOrder && coin ? { coin, targets: draftSquares, strategy } : undefined),
    [hasUnsentOrder, coin, draftSquares, strategy],
  );
  const preview = useMarchPreview(map, memberId, unsentOrder, currentTime);
  const shownMap = preview.shownMap ?? map;
  const draft = useMemo(() => ({ coin: tool === "targets" ? coin : undefined, squares: draftSquares }), [tool, coin, draftSquares]);
  const view = useKingdomView(shownMap, memberId, draft);

  const clearDraft = () => setDraftSquares(noDraftSquares);
  const addDraftSquares = (squares: readonly number[]) => setDraftSquares((drafts) => [...new Set([...drafts, ...squares])]);
  const ownCoinOn = (square: number) => (shownMap.isHeldBy(memberId, square) ? shownMap.soldierOn(square)?.coin : undefined);
  const chooseCoin = (nextCoin: CoinKind | undefined) => {
    marchStrategy.chooseCoin(nextCoin);
    clearDraft();
  };
  const strokeTargets = (squares: readonly number[]) => {
    const clickedCoin = squares.length === 1 ? ownCoinOn(squares[0]) : undefined;
    if (clickedCoin) chooseCoin(clickedCoin === coin ? undefined : clickedCoin);
    else if (coin) addDraftSquares(squares);
  };
  const onStroke = (squares: readonly number[]) => {
    if (!isPlayable) return;
    if (needsHome) commands.settleHome(squares[0]);
    else if (tool === "targets") strokeTargets(squares);
    else addDraftSquares(squares);
  };
  const selectTool = (nextTool: KingdomTool) => {
    setTool(nextTool);
    clearDraft();
    preview.stop();
  };
  const march = () => {
    if (coin && commands.march({ coin, targets: draftSquares, strategy })) clearDraft();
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
          chosenCoin={coin}
          hasOwnOrders={plan !== undefined}
          onToolSelect={selectTool}
          onRandomHome={() => commands.settleHome()}
          onMarch={march}
          onHold={() => coin && commands.hold({ coin, strategy })}
          onFollowSuperiors={() => coin && commands.followSuperiors(coin)}
          onBuild={build}
          onClearDraft={clearDraft}
          strategyButton={
            <KingdomStrategyDialog
              disabled={!coin}
              strategy={strategy}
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
