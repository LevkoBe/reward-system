import { Collection } from "@levkobe/c7one-dev";
import { useMemberAchievements } from "../commands/commands";
import { useRows } from "../data/data";
import { achievementBadgeOf } from "./achievementBadge";
import { AchievementTile } from "./AchievementTile";

export function AchievementShowcase({ memberId }: { memberId: string }) {
  const achievements = useRows("achievements");
  const memberAchievements = useMemberAchievements(memberId);
  const badges = achievements.map((achievement) =>
    achievementBadgeOf(achievement, memberAchievements.progressOf(achievement)),
  );
  return (
    <Collection
      flow="row"
      className="flex-wrap gap-3"
      items={badges}
      keyExtractor={(badge) => badge.achievementId}
      renderItem={(badge) => <AchievementTile badge={badge} />}
    />
  );
}
