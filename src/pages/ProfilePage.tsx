import { Box, Surface } from "@levkobe/c7one-dev";
import { DrawingPad } from "@levkobe/c7one-dev/drawing";
import { useItemsInView } from "../commands/commands";
import { RecordEditForm, useRows, useTable, type Profile } from "../data/data";
import { memberName, profileOf } from "../derived/derived";
import { MemberAvatar, useCurrentMember } from "../session/session";
import { useI18n } from "../i18n/i18n";
import { warriorSymbolFields } from "../rules/rules";
import { NewAchievementButton } from "./AchievementDialog";
import { AchievementShowcase } from "./AchievementShowcase";
import { CompletionJar } from "./CompletionJar";
import { OverdueLoans } from "./OverdueLoans";
import { ProfileStatsStrip } from "./ProfileStatsStrip";
import { TrophyShelf, useTrophiesOf } from "./TrophyShelf";

const profileFields = ["displayName", "avatar", warriorSymbolFields, "color"] as const;

function AvatarEditor({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const profiles = useTable("profiles");
  return (
    <Box flow="row" width="fill" className="flex-wrap items-start gap-4">
      <Box flow="column" width="60+" className="gap-2">
        <p className="text-sm text-fg-muted">{t("profile.drawAvatar")}</p>
        <DrawingPad
          value={profile.avatar}
          onChange={(avatar) => profiles.update(profile.id, { avatar })}
        />
      </Box>
      <Box flow="column" width="60+">
        <RecordEditForm
          table="profiles"
          id={profile.id}
          fields={profileFields}
        />
      </Box>
    </Box>
  );
}

export function ProfilePage() {
  const { t } = useI18n();
  const member = useCurrentMember();
  const profiles = useRows("profiles");
  const trophies = useTrophiesOf(member?.id ?? "");
  const achievements = useItemsInView("achievements", member?.id ?? "");
  if (!member) return null;
  const profile = profileOf(member.id, profiles);
  return (
    <Box flow="column" width="fill" className="c7-align gap-4 p-6">
      <OverdueLoans memberId={member.id} />
      <Surface elevated width="fill<40rem" title={memberName(member, profiles)}>
        <Box flow="row" width="fill" className="c7-align gap-4">
          <MemberAvatar member={member} size="xl" />
          <ProfileStatsStrip memberId={member.id} />
        </Box>
        {profile && <AvatarEditor profile={profile} />}
      </Surface>
      {trophies.length > 0 && (
        <Surface elevated width="fill<40rem" title={t("profile.trophies")}>
          <TrophyShelf trophies={trophies} />
        </Surface>
      )}
      <Surface elevated width="fill<40rem" title={t("profile.jar")}>
        <CompletionJar memberId={member.id} />
      </Surface>
      <Surface
        elevated
        width="fill<40rem"
        title={t("profile.achievements")}
        footer={<NewAchievementButton creator={member} />}
      >
        <AchievementShowcase memberId={member.id} achievements={achievements} />
      </Surface>
    </Box>
  );
}
