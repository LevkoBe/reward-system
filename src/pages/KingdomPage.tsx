import { useState } from "react";
import { Box, useIsMobile } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import { useKingdomCommands, useKingdomMap, useLastSeenKingdomMap } from "../commands/commands";
import { useHasLoadedOnce } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { mapColumns } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { KingdomLeaderboard } from "./KingdomLeaderboard";
import { KingdomStatus } from "./KingdomStatus";
import { KingdomToolbar } from "./KingdomToolbar";
import { Loading } from "./Loading";
import { useKingdomView } from "./useKingdomView";

const noDraftTargets: readonly number[] = [];

function MemberKingdomPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const map = useKingdomMap();
  const lastSeenMap = useLastSeenKingdomMap();
  const commands = useKingdomCommands(memberId, map);
  const [draftTargets, setDraftTargets] = useState<readonly number[]>(noDraftTargets);
  const view = useKingdomView(map, memberId, draftTargets);
  const lastSeenView = useKingdomView(lastSeenMap, memberId, noDraftTargets);
  const needsHome = map.needsHome(memberId);

  const onStroke = (squares: readonly number[]) => {
    if (needsHome) commands.settleHome(squares[0]);
    else setDraftTargets((drafts) => [...new Set([...drafts, ...squares])]);
  };
  const march = () => {
    if (commands.march(draftTargets)) setDraftTargets([]);
  };

  return (
    <Box flow="column" width="fill" height="fill">
      <KingdomStatus map={map} memberId={memberId} onForceEvent={commands.forceEvent} />
      <KingdomToolbar
        needsHome={needsHome}
        hasLostHome={needsHome && map.homeOf(memberId) !== undefined}
        hasDraft={draftTargets.length > 0}
        onRandomHome={() => commands.settleHome()}
        onMarch={march}
        onHold={commands.hold}
        onClearDraft={() => setDraftTargets([])}
      />
      <Box flow={isMobile ? "column" : "row"} width="fill" height="fill">
        <CellGrid
          columns={mapColumns}
          items={view.items}
          pieces={view.pieces}
          animateFrom={lastSeenView}
          onStroke={onStroke}
          aria-label={t("kingdom.map")}
          className="p-2 sm:p-4"
        />
        <KingdomLeaderboard map={map} />
      </Box>
    </Box>
  );
}

export function KingdomPage() {
  const member = useCurrentMember();
  const hasLoadedOnce = useHasLoadedOnce();
  if (!member) return null;
  return hasLoadedOnce ? <MemberKingdomPage memberId={member.id} /> : <Loading />;
}
