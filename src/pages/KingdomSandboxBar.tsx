import { RotateCcw, StepForward, Sunrise } from "lucide-react";
import { Box, Button, Label, Select } from "@levkobe/c7one-dev";
import { kingdomScenarios, sandboxArmyIds, type KingdomSandbox, type KingdomScenarioName, type SandboxArmyId } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { coinKinds } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { CountInput } from "./CountInput";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

export type SandboxStart = KingdomScenarioName | "empty";

interface RecruitCountsProps {
  sandbox: KingdomSandbox;
  armyId: SandboxArmyId;
  onSandboxChange: (sandbox: KingdomSandbox) => void;
}

function RecruitCounts({ sandbox, armyId, onSandboxChange }: RecruitCountsProps) {
  const { t } = useI18n();
  const countByCoin = sandbox.recruitCountByCoinOf(armyId);
  return (
    <Box flow="row" className="inline-flex c7-align flex-wrap gap-1 sm:gap-2">
      <Label className="max-sm:w-full">{t("kingdom.sandbox.recruits")}</Label>
      {coinKinds.map((coin) => (
        <Box key={coin} flow="row" title={t(`choice.coin.${coin}`)} className="inline-flex c7-align gap-1">
          <CountInput
            aria-label={`${t("kingdom.sandbox.recruits")}: ${t(`choice.coin.${coin}`)}`}
            width={12}
            className="px-1 text-center"
            count={countByCoin[coin] ?? 0}
            onCountChange={(count) => onSandboxChange(sandbox.withRecruitCount(armyId, coin, count))}
          />
          <CoinDot coin={coin} />
        </Box>
      ))}
    </Box>
  );
}

interface KingdomSandboxBarProps extends RecruitCountsProps {
  start: SandboxStart;
  onArmySelect: (armyId: SandboxArmyId) => void;
  onStart: (start: SandboxStart) => void;
}

export function KingdomSandboxBar({ sandbox, armyId, start, onSandboxChange, onArmySelect, onStart }: KingdomSandboxBarProps) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  const armyItems = sandboxArmyIds.map((id) => ({ value: id, label: ownerById.get(id)?.name ?? id }));
  const startItems = [
    { value: "empty", label: t("kingdom.sandbox.empty") },
    ...kingdomScenarios.map(({ name }) => ({ value: name, label: t(`choice.scenario.${name}`) })),
  ];
  const isOver = sandbox.map.winner !== undefined;
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-3 px-4 py-2 sm:px-6">
      <Select
        aria-label={t("kingdom.sandbox.army")}
        items={armyItems}
        value={armyId}
        onSelect={(value) => onArmySelect(value as SandboxArmyId)}
      />
      <RecruitCounts sandbox={sandbox} armyId={armyId} onSandboxChange={onSandboxChange} />
      <Button size="sm" icon={StepForward} disabled={isOver} onClick={() => onSandboxChange(sandbox.afterHour())}>
        {t("kingdom.sandbox.nextHour")}
      </Button>
      <Button size="sm" icon={Sunrise} disabled={isOver} onClick={() => onSandboxChange(sandbox.afterDawn())}>
        {t("kingdom.sandbox.nextDawn")}
      </Button>
      <Select
        aria-label={t("kingdom.sandbox.start")}
        items={startItems}
        value={start}
        onSelect={(value) => onStart(value as SandboxStart)}
      />
      <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => onStart(start)}>
        {t("kingdom.sandbox.reset")}
      </Button>
    </Box>
  );
}
