import { useState } from "react";
import { Award } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import { useGrant } from "../commands/commands";
import { useCurrentMember } from "../session/session";
import { NewAchievementButton } from "./AchievementDialog";
import { RecordTable, type Achievement } from "../data/data";
import { isGrantedByAdmin } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { GrantDialog } from "./GrantDialog";

const achievementColumns = ["name", "icon", "bonusPerLevel", "coin"] as const;

function isAutomatic(achievement: Achievement): boolean {
  return !isGrantedByAdmin(achievement);
}

export function AchievementsTab() {
  const { t } = useI18n();
  const grantTo = useGrant();
  const [grantedAchievement, setGrantedAchievement] = useState<Achievement>();
  const admin = useCurrentMember();
  const grant: RecordAction<Achievement> = {
    label: t("achievements.grant"),
    icon: Award,
    run: setGrantedAchievement,
  };

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      {admin && <NewAchievementButton creator={admin} />}
      <Surface elevated title={t("achievements.granted")}>
        <RecordTable
          table="achievements"
          columns={achievementColumns}
          filter={isGrantedByAdmin}
          sort={{ by: "name", direction: "asc" }}
          actions={[grant]}
        />
      </Surface>
      <Surface elevated title={t("achievements.automatic")}>
        <RecordTable
          table="achievements"
          columns={achievementColumns}
          filter={isAutomatic}
          sort={{ by: "name", direction: "asc" }}
        />
      </Surface>
      <GrantDialog
        achievement={grantedAchievement}
        onGrant={grantTo}
        onClose={() => setGrantedAchievement(undefined)}
      />
    </Box>
  );
}
