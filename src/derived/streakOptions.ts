import { periodWindow, type StreakOptions } from "@levkobe/c7one-dev/progression";
import { missedTurnsAllowed } from "../rules/rules";
import { repeatWindowOf, type DeedRepetition } from "./deedPeriods";

type StreakTurnOptions = Pick<StreakOptions, "maxMissedTurns" | "windowOf">;

const dayTurnOptions: StreakTurnOptions = { maxMissedTurns: missedTurnsAllowed };

export function streakTurnOptionsOf(deed: DeedRepetition): StreakTurnOptions {
  if (deed.repeat === "day") return dayTurnOptions;
  return { ...dayTurnOptions, windowOf: (date) => repeatWindowOf(deed, date) ?? periodWindow("day", date) };
}
