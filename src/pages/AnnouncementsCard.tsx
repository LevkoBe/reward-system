import { useState } from "react";
import { Megaphone } from "lucide-react";
import { Collection, Surface } from "@levkobe/c7one-dev";
import { useAnnouncementCommands } from "../commands/commands";
import type { Member } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { CreateButton } from "./CreateButton";
import { FormDialog } from "./FormDialog";
import { NoticeItem } from "./NoticeItem";
import { useDeedChoiceItems } from "./useDeedChoiceItems";
import { useNotices } from "./useNotices";

function NewAnnouncementButton({ authorId }: { authorId: string }) {
  const { t } = useI18n();
  const { publishAnnouncement } = useAnnouncementCommands();
  const deedItems = useDeedChoiceItems();
  const [isWriting, setIsWriting] = useState(false);
  return (
    <>
      <CreateButton icon={Megaphone} label={t("announcements.new")} onClick={() => setIsWriting(true)} />
      <FormDialog
        subject={isWriting ? authorId : undefined}
        title={t("announcements.new")}
        description={t("announcements.newHint")}
        items={[
          { name: "text", type: "textarea", label: t("announcements.text"), validate: true },
          {
            name: "deedId",
            type: "combobox",
            label: t("announcements.deed"),
            props: { items: deedItems, placeholder: t("rule.deedIdsPlaceholder") },
          },
        ]}
        submit={t("announcements.publish")}
        onSubmit={(memberId, { text, deedId }) => publishAnnouncement({ memberId, text, deedId: deedId || undefined })}
        onClose={() => setIsWriting(false)}
      />
    </>
  );
}

export function AnnouncementsCard({ viewer }: { viewer: Member }) {
  const { t } = useI18n();
  const notices = useNotices();
  return (
    <Surface elevated width="fill<48rem" title={t("announcements.title")} actions={<NewAnnouncementButton authorId={viewer.id} />}>
      <Collection
        items={notices}
        keyExtractor={(notice) => notice.id}
        renderItem={(notice) => <NoticeItem notice={notice} viewer={viewer} canDelete />}
        height="96-"
      />
    </Surface>
  );
}
