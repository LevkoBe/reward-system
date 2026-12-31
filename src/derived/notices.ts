import { addDays } from "@levkobe/c7one-dev";
import type { Announcement } from "../data/data";
import { popUpNoticeMaxAgeInDays } from "../rules/rules";
import type { AppUpdate } from "../updates/updates";
import { byAt } from "./rowMath";

export type AnnouncementNotice = Announcement & { kind: "announcement" };
export type Notice = AnnouncementNotice | (AppUpdate & { kind: "appUpdate" });

export function noticesOf(announcements: readonly Announcement[], appUpdates: readonly AppUpdate[]): Notice[] {
  const notices: Notice[] = [
    ...announcements.map((announcement) => ({ ...announcement, kind: "announcement" as const })),
    ...appUpdates.map((appUpdate) => ({ ...appUpdate, kind: "appUpdate" as const })),
  ];
  return notices.sort(byAt).reverse();
}

export interface NoticeViewing {
  viewerId: string;
  seenIds: readonly string[];
  now: Date;
}

export function unseenNoticesOf(notices: readonly Notice[], { viewerId, seenIds, now }: NoticeViewing): Notice[] {
  const oldestShown = addDays(now, -popUpNoticeMaxAgeInDays);
  const isByViewer = (notice: Notice) => notice.kind === "announcement" && notice.memberId === viewerId;
  return notices.filter((notice) => !isByViewer(notice) && !seenIds.includes(notice.id) && new Date(notice.at) >= oldestShown);
}
