import type { ComponentType } from "react";
import { EarnPage } from "./EarnPage";
import { GroupPage } from "./GroupPage";
import { KingdomPage } from "./KingdomPage";
import { LeaderboardPage } from "./LeaderboardPage";
import { InboxPage } from "./InboxPage";
import { LogPage } from "./LogPage";
import type { PageValue } from "./pageValues";
import { ProfilePage } from "./ProfilePage";
import { SpendPage } from "./SpendPage";
import { StatsPage } from "./StatsPage";

export const pageByValue: Record<PageValue, ComponentType> = {
  earn: EarnPage,
  spend: SpendPage,
  kingdom: KingdomPage,
  profile: ProfilePage,
  group: GroupPage,
  leaderboard: LeaderboardPage,
  stats: StatsPage,
  log: LogPage,
  inbox: InboxPage,
};

export { defaultPageByRole, pageValuesByRole } from "./pageValues";
export type { PageValue } from "./pageValues";
export { Loading } from "./Loading";
export { NewRewardsDialog } from "./NewRewardsDialog";
export { InboxContext, useInbox } from "./useInbox";
