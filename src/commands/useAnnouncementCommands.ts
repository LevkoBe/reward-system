import { useRows, useTable } from "../data/data";
import { publishAnnouncement, type AnnouncementContent } from "./announcementCommands";

export function useAnnouncementCommands() {
  const publishedAnnouncements = useRows("announcements");
  const announcements = useTable("announcements");
  return {
    publishAnnouncement: (content: AnnouncementContent) => publishAnnouncement({ announcements }, publishedAnnouncements, content),
    deleteAnnouncement: (announcementId: string) => announcements.remove(announcementId),
  };
}
