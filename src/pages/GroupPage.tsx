import { Crown } from "lucide-react";
import { Box, Collection, Icon, Item, Surface } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { MemberAvatar } from "../session/session";
import { MemberTotals } from "./MemberTotals";

function MemberCard({ member }: { member: Member }) {
  const { t } = useI18n();
  const profiles = useRows("profiles");
  return (
    <Surface elevated width="18rem">
      <Item
        icon={<MemberAvatar member={member} size="lg" />}
        description={t(`choice.role.${member.role}`)}
        trailing={member.role === "admin" && <Icon icon={Crown} className="text-accent" aria-label={t("choice.role.admin")} />}
      >
        {memberName(member, profiles)}
      </Item>
      <MemberTotals memberId={member.id} />
    </Surface>
  );
}

export function GroupPage() {
  const members = useRows("members");
  return (
    <Box flow="column" width="fill" className="p-6">
      <Collection
        flow="row"
        className="flex-wrap gap-4"
        items={members}
        keyExtractor={(member) => member.id}
        renderItem={(member) => <MemberCard member={member} />}
      />
    </Box>
  );
}
