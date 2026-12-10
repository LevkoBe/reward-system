import type { ComponentType } from "react";
import { EarnPage } from "./EarnPage";
import { GroupPage } from "./GroupPage";
import { LeaderboardPage } from "./LeaderboardPage";
import { LogPage } from "./LogPage";
import { MentorPage } from "./MentorPage";
import type { PageValue } from "./pageValues";
import { ProfilePage } from "./ProfilePage";
import { SpendPage } from "./SpendPage";
import { StatsPage } from "./StatsPage";

export const pageByValue: Record<PageValue, ComponentType> = {
  earn: EarnPage,
  spend: SpendPage,
  mentor: MentorPage,
  profile: ProfilePage,
  group: GroupPage,
  leaderboard: LeaderboardPage,
  stats: StatsPage,
  log: LogPage,
};

export { pageValuesByRole } from "./pageValues";
export type { PageValue } from "./pageValues";
