import { useState } from "react";
import { Crown } from "lucide-react";
import { Box, Collection, Icon, Item, Surface } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { MemberAvatar, useCurrentMember } from "../session/session";
import { MemberTotals } from "./MemberTotals";
import { OfferDialog } from "./OfferDialog";
import { PendingOffers } from "./PendingOffers";

function MemberCard({
  member,
  onOpen,
}: {
  member: Member;
  onOpen?: () => void;
}) {
  const { t } = useI18n();
  const profiles = useRows("profiles");
  return (
    <Surface
      as={onOpen ? "button" : "div"}
      elevated
      width="18rem"
      onClick={onOpen}
      className={onOpen && "c7-actionable text-left"}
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

export function GroupPage() {
  const members = useRows("members");
  const currentMember = useCurrentMember();
  const [receiver, setReceiver] = useState<Member>();
  const openerOf = (member: Member) =>
    currentMember && member.id !== currentMember.id
      ? () => setReceiver(member)
      : undefined;
  return (
    <Box flow="column" width="fill" className="gap-6 p-6">
      <Collection
        flow="row"
        className="flex-wrap justify-center gap-4"
        items={members}
        keyExtractor={(member) => member.id}
        renderItem={(member) => (
          <MemberCard member={member} onOpen={openerOf(member)} />
        )}
      />
      {currentMember && (
        <>
          <PendingOffers
            memberId={currentMember.id}
            isJudge={currentMember.role === "admin"}
          />
          <OfferDialog
            fromId={currentMember.id}
            receiver={receiver}
            onClose={() => setReceiver(undefined)}
          />
        </>
      )}
    </Box>
  );
}
