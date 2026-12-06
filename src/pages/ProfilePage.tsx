import { Box, Surface } from "@levkobe/c7one-dev";
import { RecordEditForm, useRows } from "../data/data";
import { memberName, profileOf } from "../derived/derived";
import { MemberAvatar, useCurrentMember } from "../session/session";
import { useI18n } from "../i18n/i18n";
import { AchievementShowcase } from "./AchievementShowcase";
import { MemberTotals } from "./MemberTotals";

const profileFields = ["displayName", "avatar"] as const;

export function ProfilePage() {
  const { t } = useI18n();
  const member = useCurrentMember();
  const profiles = useRows("profiles");
  if (!member) return null;
  const profile = profileOf(member.id, profiles);
  return (
    <Box flow="column" width="fill" className="c7-align gap-4 p-6">
      <Surface elevated width="fill<40rem" title={memberName(member, profiles)}>
        <Box flow="row" width="fill" className="c7-align gap-4">
          <MemberAvatar member={member} size="xl" />
          <MemberTotals memberId={member.id} />
        </Box>
        {profile && <RecordEditForm table="profiles" id={profile.id} fields={profileFields} />}
      </Surface>
      <Surface elevated width="fill<40rem" title={t("profile.achievements")}>
        <AchievementShowcase memberId={member.id} />
      </Surface>
    </Box>
  );
}
