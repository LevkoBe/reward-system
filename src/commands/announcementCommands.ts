import type { Announcement, NewRowIn } from "../data/data";
import { byAt } from "../derived/derived";
import { maxAnnouncementsPerMember } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface AnnouncementTables {
  announcements: Pick<WriterOf<"announcements">, "insert" | "remove">;
}

export type AnnouncementContent = Omit<NewRowIn<"announcements">, "at">;

export function publishAnnouncement(
  tables: AnnouncementTables,
  publishedAnnouncements: readonly Announcement[],
  content: AnnouncementContent,
  at = now(),
): void {
  const ownNewestFirst = publishedAnnouncements.filter(({ memberId }) => memberId === content.memberId).sort(byAt).reverse();
  for (const { id } of ownNewestFirst.slice(maxAnnouncementsPerMember - 1)) tables.announcements.remove(id);
  tables.announcements.insert({ ...content, at });
}
