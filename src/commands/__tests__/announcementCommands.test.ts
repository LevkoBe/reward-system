import { describe, expect, it } from "vitest";
import type { Announcement } from "../../data/data";
import { maxAnnouncementsPerMember } from "../../rules/rules";
import { publishAnnouncement } from "../commands";
import { memoryTable, nextTime } from "./memoryGroup";

function announcementBoard() {
  const announcements: Announcement[] = [];
  const tables = { announcements: memoryTable(announcements) };
  const publish = (memberId: string, text: string) => publishAnnouncement(tables, [...announcements], { memberId, text }, nextTime());
  const textsOf = (memberId: string) => announcements.filter((row) => row.memberId === memberId).map(({ text }) => text);
  return { publish, textsOf };
}

describe("publishAnnouncement", () => {
  it("replaces only the author's oldest announcement once they reach the limit", () => {
    const { publish, textsOf } = announcementBoard();
    publish("bob", "from Bob");
    for (let number = 1; number <= maxAnnouncementsPerMember; number++) publish("ann", `${number}`);
    expect(textsOf("ann")).toHaveLength(maxAnnouncementsPerMember);
    publish("ann", "newest");
    expect(textsOf("ann")).toHaveLength(maxAnnouncementsPerMember);
    expect(textsOf("ann")).not.toContain("1");
    expect(textsOf("ann")).toContain("newest");
    expect(textsOf("bob")).toEqual(["from Bob"]);
  });
});
