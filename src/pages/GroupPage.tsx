import { useState } from "react";
import { Crown } from "lucide-react";
import { Box, Collection, Icon, Item, Surface } from "@levkobe/c7one-dev";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { useRows, type Member } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { periodOptions, type ReportPeriod } from "../rules/rules";
import { MemberAvatar, useCurrentMember } from "../session/session";
import { AnnouncementsCard } from "./AnnouncementsCard";
import { LeaderboardCard } from "./LeaderboardCard";
import { MemberProfileDialog } from "./MemberProfileDialog";
import { MemberTotals } from "./MemberTotals";
import { GiftDialog } from "./GiftDialog";
import { PendingGifts } from "./PendingGifts";
import { PeriodSelect } from "./PeriodSelect";
import { PlayersEarningsCard } from "./PlayersEarningsCard";

function MemberCard({
  member,
  onOpen,
}: {
  member: Member;
  onOpen: () => void;
}) {
  const { t } = useI18n();
  const profiles = useRows("profiles");
  return (
    <Surface
      as="button"
      elevated
      width="18rem"
      onClick={onOpen}
      className="c7-actionable text-left"
    >
      <Item
        icon={<MemberAvatar member={member} size="lg" />}
        description={t(`choice.role.${member.role}`)}
        trailing={
          member.role === "admin" && (
            <Icon
              icon={Crown}
              className="text-accent"
              aria-label={t("choice.role.admin")}
            />
          )
        }
      >
        {memberName(member, profiles)}
      </Item>
      <MemberTotals memberId={member.id} />
    </Surface>
  );
}

function GroupStandings() {
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const window = periodWindow(period, new Date(), periodOptions);
  return (
    <Box flow="column" width="fill" className="c7-align gap-4">
      <Box flow="row" width="fill<48rem">
        <PeriodSelect period={period} onSelect={setPeriod} />
      </Box>
      <LeaderboardCard window={window} />
      <PlayersEarningsCard window={window} />
    </Box>
  );
}

function MemberCards({ viewerId }: { viewerId: string }) {
  const members = useRows("members");
  const [shownMember, setShownMember] = useState<Member>();
  const [receiver, setReceiver] = useState<Member>();
  const startGift = () => {
    setReceiver(shownMember);
    setShownMember(undefined);
  };
  return (
    <>
      <Collection
        flow="row"
        className="flex-wrap justify-center gap-4"
        items={members}
        keyExtractor={(member) => member.id}
        renderItem={(member) => <MemberCard member={member} onOpen={() => setShownMember(member)} />}
      />
      {shownMember && (
        <MemberProfileDialog
          member={shownMember}
          onGift={shownMember.id === viewerId ? undefined : startGift}
          onClose={() => setShownMember(undefined)}
        />
      )}
      <GiftDialog fromId={viewerId} receiver={receiver} onClose={() => setReceiver(undefined)} />
    </>
  );
}

export function GroupPage() {
  const currentMember = useCurrentMember();
  if (!currentMember) return null;
  return (
    <Box flow="column" width="fill" className="gap-6 p-6">
      <MemberCards viewerId={currentMember.id} />
      <PendingGifts memberId={currentMember.id} />
      <Box width="fill" className="c7-align">
        <AnnouncementsCard viewer={currentMember} />
      </Box>
      <GroupStandings />
    </Box>
  );
}
