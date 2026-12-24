import { useMemo, useState } from "react";
import { RotateCcw, StepForward } from "lucide-react";
import { Body, Box, Button, Fold, Select } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import { useRows } from "../data/data";
import { kingdomScenarios, marchScenarioHours, scenarioMapOf, scenarioWithMemberIds } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useKingdomView } from "./useKingdomView";

export function KingdomScenarioPanel() {
  const { t } = useI18n();
  const memberIds = useRows("members").map((member) => member.id);
  const [scenarioName, setScenarioName] = useState(kingdomScenarios[0].name);
  const [hours, setHours] = useState(0);
  const scenario = kingdomScenarios.find(({ name }) => name === scenarioName) ?? kingdomScenarios[0];
  const memberKey = memberIds.join(",");
  const map = useMemo(() => {
    const scenarioMap = scenarioMapOf(scenarioWithMemberIds(scenario, memberIds));
    marchScenarioHours(scenarioMap, hours);
    return scenarioMap;
  }, [scenario, memberKey, hours]);
  const view = useKingdomView(map, memberIds[0] ?? "");
  const scenarioItems = kingdomScenarios.map(({ name }) => ({ value: name, label: name }));
  const selectScenario = (name: string) => {
    setScenarioName(name);
    setHours(0);
  };

  return (
    <Fold summary={t("kingdom.scenarios")} className="px-4 pb-4 sm:px-6">
      <Box flow="column" width="fill" className="gap-3 pt-2">
        <Box flow="row" width="fill" className="c7-align flex-wrap gap-2">
          <Select aria-label={t("kingdom.scenario")} items={scenarioItems} value={scenario.name} onSelect={selectScenario} />
          <Button size="sm" icon={StepForward} onClick={() => setHours((count) => count + 1)}>
            {t("kingdom.scenario.nextHour")}
          </Button>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setHours(0)}>
            {t("kingdom.scenario.reset")}
          </Button>
          <Body className="text-sm text-fg-muted">{t("kingdom.scenario.hours", { count: hours })}</Body>
        </Box>
        <CellGrid columns={map.board.side} items={view.items} pieces={view.pieces} aria-label={t("kingdom.scenario")} width="24rem" height="24rem" />
      </Box>
    </Fold>
  );
}
