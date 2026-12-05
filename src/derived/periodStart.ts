export const leaderboardPeriods = ["all", "month", "week"] as const;
export type LeaderboardPeriod = (typeof leaderboardPeriods)[number];

const daysSinceMondayByWeekday = [6, 0, 1, 2, 3, 4, 5];

function startOfMonth(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), 1);
}

function startOfWeek(day: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - daysSinceMondayByWeekday[day.getDay()]);
}

export function periodStart(period: LeaderboardPeriod, now: Date): Date | undefined {
  if (period === "month") return startOfMonth(now);
  if (period === "week") return startOfWeek(now);
  return undefined;
}
