import { describe, expect, it } from "vitest";
import { claim } from "../../commands/commands";
import { deedRow, memoryGroup } from "../../commands/__tests__/memoryGroup";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { periodOptions, periods } from "../../rules/rules";
import { repeatWindowOf } from "../deedPeriods";
import { isDueOn, standingOf } from "../derived";

const monday = new Date(2026, 11, 14, 10);
const tuesday = new Date(2026, 11, 15, 10);
const wednesday = new Date(2026, 11, 16, 10);
const sunday = new Date(2026, 11, 20, 10);
const mondayWednesdayFriday = "0 0 * * 1,3,5";

describe("custom deed periods", () => {
  const deed = deedRow({ repeat: "custom", schedule: mondayWednesdayFriday });

  it("keeps a deed done on a cron day finished until the next cron day", () => {
    const group = memoryGroup();
    claim(group.tables, group.records(), "ann", deed, 1, monday.toISOString());
    const standingAt = (now: Date) => standingOf(deed, { memberId: "ann", records: group.records(), now });
    expect(standingAt(tuesday)).toBe("finished");
    expect(standingAt(wednesday)).toBe("open");
  });

  it("is due on the last day before the next cron day", () => {
    expect(isDueOn(deed, monday)).toBe(false);
    expect(isDueOn(deed, tuesday)).toBe(true);
    expect(isDueOn(deed, sunday)).toBe(true);
  });

  it("never comes due while its schedule isn't a cron pattern", () => {
    const brokenDeed = deedRow({ repeat: "custom", schedule: "every Monday" });
    expect(isDueOn(brokenDeed, tuesday)).toBe(false);
  });
});

describe("named repeats on cron", () => {
  const days = [new Date(2026, 0, 1, 0, 5), new Date(2026, 1, 28, 23, 50), new Date(2026, 11, 20, 10), new Date(2026, 11, 21, 10)];

  it("give the same period as the calendar for every day, week, month and year", () => {
    for (const period of periods) {
      for (const day of days) {
        expect(repeatWindowOf({ repeat: period, schedule: undefined }, day)).toEqual(periodWindow(period, day, periodOptions));
      }
    }
  });
});
