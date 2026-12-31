import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Body, Box, Button, FullscreenButton, useIsMobile } from "@levkobe/c7one-dev";
import { useKingdomCommands, useKingdomMap, useLastSeenKingdomMap, usePastKingdomMaps } from "../commands/commands";
import { useDataStatus, useHasLoadedOnce } from "../data/data";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { KingdomBanner } from "./KingdomBanner";
import { KingdomField } from "./KingdomField";
import { KingdomSandboxPage } from "./KingdomSandboxPage";
import { KingdomStatus, NextMoveCountdown } from "./KingdomStatus";
import { Loading } from "./Loading";

function OpenSandboxButton({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <Button variant="secondary" size="sm" icon={FlaskConical} onClick={onOpen}>
      {t("kingdom.sandbox")}
    </Button>
  );
}

interface KingdomBoardProps {
  map: KingdomMap;
  memberId: string;
  onSandboxOpen: () => void;
}

function KingdomBoard({ map, memberId, onSandboxOpen }: KingdomBoardProps) {
  const lastSeenMap = useLastSeenKingdomMap();
  const pastMaps = usePastKingdomMaps();
  const commands = useKingdomCommands(memberId, map);
  const hasStarted = Date.now() >= map.gameInfo.startsAtMs;
  const isOnline = useDataStatus() !== "offline";
  const isPlayable = hasStarted && isOnline && !map.winner;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreen = { isFullscreen, onFullscreenChange: setIsFullscreen };
  const isClockInToolbar = (useIsMobile() || isFullscreen) && isPlayable;
  const clock = <NextMoveCountdown />;
  return (
    <Box flow="column" width="fill" height="fill">
      <KingdomStatus map={map} memberId={memberId} clock={!isClockInToolbar && clock}>
        <OpenSandboxButton onOpen={onSandboxOpen} />
        <FullscreenButton {...fullscreen} />
      </KingdomStatus>
      <KingdomBanner map={map} hasStarted={hasStarted} isOnline={isOnline} />
      <KingdomField
        map={map}
        lastSeenMap={lastSeenMap}
        pastMaps={pastMaps}
        memberId={memberId}
        commands={commands}
        isPlayable={isPlayable}
        toolbarClock={isClockInToolbar && clock}
        currentTime={() => new Date()}
        {...fullscreen}
      />
    </Box>
  );
}

function MemberKingdomPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const map = useKingdomMap();
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const openSandbox = () => setIsSandboxOpen(true);
  if (isSandboxOpen) return <KingdomSandboxPage onLeave={() => setIsSandboxOpen(false)} />;
  if (!map)
    return (
      <Box flow="column" width="fill" className="items-start gap-3 p-6">
        <Body className="text-fg-muted">{t("kingdom.noGame")}</Body>
        <OpenSandboxButton onOpen={openSandbox} />
      </Box>
    );
  return <KingdomBoard key={map.gameInfo.game} map={map} memberId={memberId} onSandboxOpen={openSandbox} />;
}

export function KingdomPage() {
  const member = useCurrentMember();
  const hasLoadedOnce = useHasLoadedOnce();
  if (!member) return null;
  return hasLoadedOnce ? <MemberKingdomPage memberId={member.id} /> : <Loading />;
}
