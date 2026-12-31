import { useState } from "react";
import { Check, Megaphone, Plus, Sparkles, Trash2 } from "lucide-react";
import { Body, Box, Button, IconButton, Item } from "@levkobe/c7one-dev";
import { useAnnouncementCommands, useStoreCommands, useStoreDeeds } from "../commands/commands";
import type { Deed, Member } from "../data/data";
import { deedPriceOf, isMentor, type AnnouncementNotice, type Notice } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CoinBadge } from "./CoinBadge";
import { useMemberNameById } from "./useMemberNameById";

function AddDeedButton({ deed, viewerId }: { deed: Deed; viewerId: string }) {
  const { t } = useI18n();
  const { addFromStore } = useStoreCommands(viewerId);
  const [isAdded, setIsAdded] = useState(false);
  const add = () => {
    addFromStore(deed);
    setIsAdded(true);
  };
  return (
    <Button variant="secondary" size="sm" icon={isAdded ? Check : Plus} disabled={isAdded} onClick={add}>
      {t(isAdded ? "store.added" : "store.add")}
    </Button>
  );
}

function AnnouncedDeed({ notice, viewer }: { notice: AnnouncementNotice; viewer: Member }) {
  const deed = useStoreDeeds().find(({ id }) => id === notice.deedId);
  if (!deed) return null;
  const canAdd = viewer.role === "player" && deed.ownerId !== viewer.id;
  return (
    <Box flow="row" width="fill" data-announced-deed="" className="c7-align flex-wrap gap-2 text-sm">
      {deed.name}
      <CoinBadge price={deedPriceOf(deed)} />
      {canAdd && <AddDeedButton deed={deed} viewerId={viewer.id} />}
    </Box>
  );
}

function DeleteAnnouncementButton({ announcementId }: { announcementId: string }) {
  const { t } = useI18n();
  const { deleteAnnouncement } = useAnnouncementCommands();
  return <IconButton icon={Trash2} label={t("announcements.delete")} onClick={() => deleteAnnouncement(announcementId)} />;
}

function useNoticeSource(notice: Notice): string {
  const { t, locale } = useI18n();
  const memberNameById = useMemberNameById();
  const author = notice.kind === "announcement" ? memberNameById.get(notice.memberId) ?? "" : t("announcements.app");
  return `${author} · ${new Date(notice.at).toLocaleDateString(locale)}`;
}

interface NoticeItemProps {
  notice: Notice;
  viewer: Member;
  canDelete?: boolean;
}

export function NoticeItem({ notice, viewer, canDelete = false }: NoticeItemProps) {
  const source = useNoticeSource(notice);
  const isDeletable = canDelete && notice.kind === "announcement" && (isMentor(viewer) || notice.memberId === viewer.id);
  return (
    <Box flow="column" width="fill" data-notice="" className="gap-1 py-2">
      <Item
        width="fill"
        icon={notice.kind === "announcement" ? Megaphone : Sparkles}
        className="text-sm text-fg-muted"
        trailing={isDeletable && <DeleteAnnouncementButton announcementId={notice.id} />}
      >
        {source}
      </Item>
      <Body className="whitespace-pre-line wrap-anywhere">{notice.text}</Body>
      {notice.kind === "announcement" && <AnnouncedDeed notice={notice} viewer={viewer} />}
    </Box>
  );
}
