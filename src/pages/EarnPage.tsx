import { Box, SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { DeedTree } from "./DeedTree";
import { Inbox } from "./Inbox";

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          {
            value: "habits",
            label: t("earn.habits"),
            content: <DeedTree memberId={memberId} kind="habit" layout="tidy" />,
          },
          {
            value: "one-time",
            label: t("earn.oneTime"),
            content: <DeedTree memberId={memberId} kind="one-time" layout="outline" showsDone />,
          },
          { value: "inbox", label: t("earn.inbox"), content: <Inbox memberId={memberId} /> },
        ]}
      />
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  return member ? <MemberEarnPage memberId={member.id} /> : null;
}
