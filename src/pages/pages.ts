import type { ComponentType } from "react";
import { AdminPage } from "./AdminPage";
import { EarnPage } from "./EarnPage";
import { GroupPage } from "./GroupPage";
import { LeaderboardPage } from "./LeaderboardPage";
import { LogPage } from "./LogPage";
import type { PageValue } from "./pageValues";
import { ProfilePage } from "./ProfilePage";
import { SpendPage } from "./SpendPage";

export const pageByValue: Record<PageValue, ComponentType> = {
  earn: EarnPage,
  spend: SpendPage,
  admin: AdminPage,
  profile: ProfilePage,
  group: GroupPage,
  leaderboard: LeaderboardPage,
  log: LogPage,
};

export { pageValuesByRole } from "./pageValues";
export type { PageValue } from "./pageValues";
