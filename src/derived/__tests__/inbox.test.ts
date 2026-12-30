import { describe, expect, it } from "vitest";
import type { Member } from "../../data/data";
import { claim, submit } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime, noDayWork } from "../../commands/__tests__/memoryGroup";
import { inboxOf, Publications } from "../derived";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const ann = "ann";

describe("a submitted day in the mentor's inbox", () => {
  it("lists each deed once with its net count, and a missed deed on its own line", () => {
    const group = memoryGroup();
    const brushTeeth = deedRow({ id: "brush", name: "Brush teeth" });
    const tidyRoom = deedRow({ id: "tidy", name: "Tidy room" });
    claim(group.tables, group.records(), ann, brushTeeth, 1, nextTime());
    claim(group.tables, group.records(), ann, brushTeeth, 1, nextTime());
    claim(group.tables, group.records(), ann, tidyRoom, 1, nextTime());
    submit(group.tables, group.records(), ann, { ...noDayWork, missedDeeds: [tidyRoom] }, nextTime());

    const [entry] = inboxOf(
      {
        itemsByTable: { deeds: [brushTeeth, tidyRoom], rewards: [], achievements: [] },
        publications: new Publications([]),
        earnRecords: group.records(),
        spendRecords: group.spendRecords(),
      },
      mentor,
    );

    expect(entry.kind).toBe("submission");
    const lines = entry.kind === "submission" ? entry.lines : [];
    expect(lines.map((line) => [line.deed?.name, line.isMissed, line.claims.map((row) => row.sign)])).toEqual([
      ["Brush teeth", false, [1, 1]],
      ["Tidy room", false, [1]],
      ["Tidy room", true, [-1]],
    ]);
  });
});
