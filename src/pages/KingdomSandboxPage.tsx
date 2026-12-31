import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Box, Button, FullscreenButton, Unit, useIsMobile } from "@levkobe/c7one-dev";
import { kingdomCommandsOf, type KingdomTables } from "../commands/commands";
import { KingdomSandbox, kingdomScenarios, sandboxArmyIds, type SandboxArmyId } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { goldenAngleColor } from "../look/look";
import { KingdomWinnerBanner } from "./KingdomBanner";
import { KingdomField } from "./KingdomField";
import { KingdomSandboxBar, type SandboxStart } from "./KingdomSandboxBar";
import { KingdomStatus } from "./KingdomStatus";
import { KingdomOwnerByIdContext, symbolByCoinOf } from "./useKingdomOwnerById";

function useArmyOwnerById() {
  const { t } = useI18n();
  return useMemo(
    () =>
      new Map(
        sandboxArmyIds.map((armyId, index) => {
          const name = t("kingdom.sandbox.armyName", { number: index + 1 });
          return [armyId as string, { name, color: goldenAngleColor(index), symbolByCoin: symbolByCoinOf() }];
        }),
      ),
    [t],
  );
}

function useKingdomSandbox() {
  const [sandbox, setSandbox] = useState(() => KingdomSandbox.startingFrom());
  const [start, setStart] = useState<SandboxStart>("empty");
  const [startCount, setStartCount] = useState(0);
  const startFrom = (nextStart: SandboxStart) => {
    setSandbox(KingdomSandbox.startingFrom(kingdomScenarios.find(({ name }) => name === nextStart)));
    setStart(nextStart);
    setStartCount((count) => count + 1);
  };
  return { sandbox, setSandbox, start, startCount, startFrom };
}

function SandboxClock({ sandbox }: { sandbox: KingdomSandbox }) {
  const { t } = useI18n();
  return (
    <Unit as="span" className="text-fg-muted tabular-nums">
      {t("kingdom.sandbox.clock", { day: sandbox.day, hour: sandbox.hourOfDay })}
    </Unit>
  );
}

export function KingdomSandboxPage({ onLeave }: { onLeave: () => void }) {
  const { t } = useI18n();
  const { sandbox, setSandbox, start, startCount, startFrom } = useKingdomSandbox();
  const [armyId, setArmyId] = useState<SandboxArmyId>(sandboxArmyIds[0]);
  const { map } = sandbox;
  const isPlayable = !map.winner;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreen = { isFullscreen, onFullscreenChange: setIsFullscreen };
  const isClockInToolbar = (useIsMobile() || isFullscreen) && isPlayable;
  const clock = <SandboxClock sandbox={sandbox} />;
  const tables: KingdomTables = {
    kingdomOrders: { insert: (order) => setSandbox((current) => current.withOrder(order)) },
  };
  return (
    <KingdomOwnerByIdContext value={useArmyOwnerById()}>
      <Box flow="column" width="fill" height="fill">
        <KingdomStatus map={map} memberId={armyId} clock={!isClockInToolbar && clock}>
          <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={onLeave}>
            {t("kingdom.sandbox.leave")}
          </Button>
          <FullscreenButton {...fullscreen} />
        </KingdomStatus>
        <KingdomSandboxBar
          sandbox={sandbox}
          armyId={armyId}
          start={start}
          onSandboxChange={setSandbox}
          onArmySelect={setArmyId}
          onStart={startFrom}
        />
        <KingdomWinnerBanner map={map} textOf={(winner) => t("kingdom.sandbox.winner", winner)} />
        <KingdomField
          key={`${armyId}:${startCount}`}
          map={map}
          pastMaps={sandbox.pastMaps.length > 0 ? () => sandbox.pastMaps : undefined}
          memberId={armyId}
          commands={kingdomCommandsOf(tables, map, armyId)}
          isPlayable={isPlayable}
          toolbarClock={isClockInToolbar && clock}
          currentTime={() => sandbox.time}
          {...fullscreen}
        />
      </Box>
    </KingdomOwnerByIdContext>
  );
}
