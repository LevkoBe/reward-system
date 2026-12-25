import { useState } from "react";
import { removeAchievement } from "../commands/commands";
import { useRows, useTable, type Achievement } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { ConfirmDeletionDialog } from "./ConfirmDeletionDialog";

function DeleteAchievementDialog({ achievement, onClose }: { achievement: Achievement; onClose: () => void }) {
  const { t } = useI18n();
  const achievements = useTable("achievements");
  const rewards = useTable("rewards");
  const lockedRewards = useRows("rewards").filter((reward) => reward.gateAchievementId === achievement.id);
  const shownRewards = lockedRewards.filter((reward) => !reward.archived);
  const unlocking = t("achievements.deleteUnlocks", { rewards: shownRewards.map((reward) => reward.name).join(", ") });
  const consequences = [t("achievements.deleteDescription"), ...(shownRewards.length > 0 ? [unlocking] : [])];
  return (
    <ConfirmDeletionDialog
      title={t("achievements.deleteTitle", { name: achievement.name })}
      description={consequences.join(" ")}
      confirmLabel={t("item.delete")}
      onConfirm={() => {
        removeAchievement({ achievements, rewards }, achievement, lockedRewards);
        onClose();
      }}
      onClose={onClose}
    />
  );
}

export function useAchievementDeletion() {
  const [achievementToDelete, setAchievementToDelete] = useState<Achievement>();
  const achievementDeletionDialog = achievementToDelete && (
    <DeleteAchievementDialog achievement={achievementToDelete} onClose={() => setAchievementToDelete(undefined)} />
  );
  return { deleteAchievement: setAchievementToDelete, achievementDeletionDialog };
}
