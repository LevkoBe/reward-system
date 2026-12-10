import { Box, Collection } from "@levkobe/c7one-dev";
import {
  useItemsInView,
  useMemberAchievements,
  usePublications,
} from "../commands/commands";
import type { Achievement } from "../data/data";
import { achievementBadgeOf } from "./achievementBadge";
import { AchievementTile } from "./AchievementTile";
import { ItemActions } from "./ItemEditor";

export function AchievementShowcase({ memberId }: { memberId: string }) {
  const achievements = useItemsInView("achievements", memberId);
  const memberAchievements = useMemberAchievements(memberId);
  const publications = usePublications();
  const isOwn = (achievement: Achievement) => publications.statusOf(achievement) !== "public";
  return (
    <Collection
      flow="row"
      className="flex-wrap gap-3"
      items={achievements}
      keyExtractor={(achievement) => achievement.id}
      renderItem={(achievement) => {
        const tile = (
          <AchievementTile badge={achievementBadgeOf(achievement, memberAchievements.progressOf(achievement))} />
        );
        if (!isOwn(achievement)) return tile;
        return (
          <Box flow="column" className="gap-2">
            {tile}
            <ItemActions table="achievements" item={achievement} />
          </Box>
        );
      }}
    />
  );
}
