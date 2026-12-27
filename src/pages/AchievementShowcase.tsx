import { Box, Collection } from "@levkobe/c7one-dev";
import { useMemberAchievements, usePublications } from "../commands/commands";
import type { Achievement } from "../data/data";
import { AchievementTile } from "./AchievementTile";
import { ItemActions } from "./ItemEditor";

interface AchievementShowcaseProps {
  memberId: string;
  achievements: Achievement[];
}

export function AchievementShowcase({ memberId, achievements }: AchievementShowcaseProps) {
  const memberAchievements = useMemberAchievements(memberId);
  const publications = usePublications();
  const isOwn = (achievement: Achievement) => publications.statusOf(achievement) !== "public";
  return (
    <Collection
      flow="row"
      className="flex-wrap justify-center gap-3"
      items={achievements}
      keyExtractor={(achievement) => achievement.id}
      renderItem={(achievement) => {
        const tile = (
          <AchievementTile
            achievement={achievement}
            progress={memberAchievements.progressOf(achievement)}
            memberId={memberId}
          />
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
