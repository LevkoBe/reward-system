import { Box, Button, Modal } from "@levkobe/c7one-dev";
import { useHasLoadedOnce, type Member } from "../data/data";
import { unseenNoticesOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useGroups } from "../session/session";
import { NoticeItem } from "./NoticeItem";
import { useNewBonuses } from "./useNewBonuses";
import { useNotices } from "./useNotices";

export function NewNoticesDialog({ viewer }: { viewer: Member }) {
  const { t } = useI18n();
  const { currentGroup, rememberNoticesSeen } = useGroups();
  const hasLoadedOnce = useHasLoadedOnce();
  const { newBonuses } = useNewBonuses(viewer.id);
  const notices = useNotices();
  const seenIds = currentGroup?.seenNoticeIdsByMemberId?.[viewer.id] ?? [];
  const unseenNotices = unseenNoticesOf(notices, { viewerId: viewer.id, seenIds, now: new Date() });
  const markSeen = () => currentGroup && rememberNoticesSeen(currentGroup, viewer.id, notices.map(({ id }) => id));

  return (
    <Modal
      open={hasLoadedOnce && newBonuses.length === 0 && unseenNotices.length > 0}
      onOpenChange={(open) => !open && markSeen()}
      title={t("announcements.newTitle")}
      footer={
        <Box flow="row" width="fill" className="justify-end">
          <Button onClick={markSeen}>{t("announcements.close")}</Button>
        </Box>
      }
    >
      {unseenNotices.map((notice) => (
        <NoticeItem key={notice.id} notice={notice} viewer={viewer} />
      ))}
    </Modal>
  );
}
