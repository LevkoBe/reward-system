import { Box, Surface } from "@levkobe/c7one-dev";
import { RecordEditForm, useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useGroupRenaming } from "../session/session";

const settingsFields = [
  "groupName",
  "currencyName",
  "moneyName",
  "adminPin",
  ["rollBonus", "rollBonusCoin"],
  ["starBonus", "starBonusCoin"],
  "exchangeFee",
] as const;

export function SettingsTab() {
  const { t } = useI18n();
  const [settings] = useRows("settings");
  const renameCurrentGroup = useGroupRenaming();
  return (
    <Box flow="column" width="fill" className="c7-align p-6">
      <Surface elevated width="fill<32rem" title={t("admin.settings")}>
        {settings && (
          <RecordEditForm
            table="settings"
            id={settings.id}
            fields={settingsFields}
            onSaved={(saved) => renameCurrentGroup(saved.groupName)}
          />
        )}
      </Surface>
    </Box>
  );
}
