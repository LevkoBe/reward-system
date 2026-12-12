import type { ComponentType } from "react";
import { EarnPage } from "./EarnPage";
import { GroupPage } from "./GroupPage";
import { KingdomPage } from "./KingdomPage";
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
  kingdom: KingdomPage,
  mentor: MentorPage,
  profile: ProfilePage,
  group: GroupPage,
  leaderboard: LeaderboardPage,
  stats: StatsPage,
  log: LogPage,
};

export { pageValuesByRole } from "./pageValues";
export type { PageValue } from "./pageValues";
export { Loading } from "./Loading";
