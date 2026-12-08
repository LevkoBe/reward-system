import { Award, Flame } from "lucide-react";
import { Box, Item } from "@levkobe/c7one-dev";
import { useMemberAchievements, useMemberStats } from "../commands/commands";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { MemberTotals } from "./MemberTotals";

export function ProfileStatsStrip({ memberId }: { memberId: string }) {
  const { t, tn } = useI18n();
  const achievements = useRows("achievements");
  const memberAchievements = useMemberAchievements(memberId);
  const stats = useMemberStats(memberId);
  const reachedCount = achievements.filter(
    (achievement) => memberAchievements.progressOf(achievement).level > 0,
  ).length;
  return (
    <Box flow="column" width="fill">
      <MemberTotals memberId={memberId} />
      <Item icon={Flame} trailing={tn("stats.streakDays", stats.bestStreak())}>
        {t("profile.bestStreak")}
      </Item>
      <Item
        icon={Award}
        trailing={t("profile.achievementCount", {
          count: reachedCount,
          total: achievements.length,
        })}
      >
        {t("profile.achievementsReached")}
      </Item>
    </Box>
  );
}
