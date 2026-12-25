import { useState } from "react";
import { Award, Pencil, Trash2 } from "lucide-react";
import { Box, Surface } from "@levkobe/c7one-dev";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import { useGrant } from "../commands/commands";
import { useCurrentMember } from "../session/session";
import { EditAchievementDialog, NewAchievementButton } from "./AchievementDialog";
import { RecordTable, type Achievement } from "../data/data";
import { isGrantedByAdmin, isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { GrantDialog } from "./GrantDialog";
import { useAchievementDeletion } from "./useAchievementDeletion";

const achievementColumns = ["name", "icon", "bonusRate"] as const;

function isPublicGranted(achievement: Achievement): boolean {
  return isPublic(achievement) && isGrantedByAdmin(achievement);
}

function isPublicAutomatic(achievement: Achievement): boolean {
  return isPublic(achievement) && !isGrantedByAdmin(achievement);
}

export function AchievementsTab() {
  const { t } = useI18n();
  const grantTo = useGrant();
  const [grantedAchievement, setGrantedAchievement] = useState<Achievement>();
  const [editedAchievement, setEditedAchievement] = useState<Achievement>();
  const { deleteAchievement, achievementDeletionDialog } = useAchievementDeletion();
  const admin = useCurrentMember();
  const grant: RecordAction<Achievement> = {
    label: t("achievements.grant"),
    icon: Award,
    run: setGrantedAchievement,
  };
  const editActions: RecordAction<Achievement>[] = [
    { label: t("achievements.edit"), icon: Pencil, run: setEditedAchievement },
    { label: t("item.delete"), icon: Trash2, tone: "error", run: deleteAchievement },
  ];

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      {admin && <NewAchievementButton creator={admin} />}
      <Surface elevated title={t("achievements.granted")}>
        <RecordTable
          table="achievements"
          columns={achievementColumns}
          filter={isPublicGranted}
          sort={{ by: "name", direction: "asc" }}
          actions={[grant, ...editActions]}
        />
      </Surface>
      <Surface elevated title={t("achievements.automatic")}>
        <RecordTable
          table="achievements"
          columns={achievementColumns}
          filter={isPublicAutomatic}
          sort={{ by: "name", direction: "asc" }}
          actions={editActions}
        />
      </Surface>
      {admin && editedAchievement && (
        <EditAchievementDialog
          achievement={editedAchievement}
          editor={admin}
          onClose={() => setEditedAchievement(undefined)}
        />
      )}
      {achievementDeletionDialog}
      <GrantDialog
        achievement={grantedAchievement}
        onGrant={grantTo}
        onClose={() => setGrantedAchievement(undefined)}
      />
    </Box>
  );
}
