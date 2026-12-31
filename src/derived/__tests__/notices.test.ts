import { describe, expect, it } from "vitest";
import type { Announcement } from "../../data/data";
import { noticesOf, unseenNoticesOf } from "../derived";

const now = new Date("2026-12-31T12:00:00Z");

function announcement(id: string, memberId: string, at: string): Announcement {
  return { id, memberId, text: id, at } as Announcement;
}

const early = announcement("early", "bob", "2026-12-30T08:00:00Z");
const late = announcement("late", "bob", "2026-12-31T10:00:00Z");
const appUpdate = { id: "update", at: "2026-12-31", text: "What changed" };

function unseenIds(announcements: Announcement[], seenIds: string[] = []): string[] {
  return unseenNoticesOf(noticesOf(announcements, [appUpdate]), { viewerId: "ann", seenIds, now }).map(({ id }) => id);
}

describe("notices", () => {
  it("mixes announcements and app updates, newest first", () => {
    expect(noticesOf([early, late], [appUpdate]).map(({ id }) => id)).toEqual(["late", "update", "early"]);
  });

  it("leaves out the viewer's own, the seen and the ones older than two weeks", () => {
    const own = announcement("own", "ann", "2026-12-31T09:00:00Z");
    const old = announcement("old", "bob", "2026-12-10T09:00:00Z");
    expect(unseenIds([own, old, early, late], ["late"])).toEqual(["update", "early"]);
  });

  it("still shows an announcement that arrives after a newer one was seen", () => {
    expect(unseenIds([late, early], ["late", "update"])).toEqual(["early"]);
  });
});
