import { createElement, useEffect, useState } from "react";
import { AppShell, Pages, Unit, useHashRoute } from "@levkobe/c7one-dev";
import { useIdeaConversion, useSettle } from "./commands/commands";
import type { Member } from "./data/data";
import { useI18n } from "./i18n/i18n";
import { defaultPageByRole, Loading, pageByValue, pageValuesByRole, useInbox, type PageValue } from "./pages/pages";
import {
  GroupHeaderActions,
  GroupSession,
  MemberGate,
  useCurrentMember,
  useGroupNameFromSettings,
  useIsAdminDevice,
} from "./session/session";


function ignoreUnknownRoute() {}

function useInboxOpenedOnArrival(waitingCount: number, pageValues: readonly PageValue[]) {
  const [, navigate] = useHashRoute();
  const [opensInbox] = useState(waitingCount > 0 && pageValues.includes("inbox"));
  useEffect(() => {
    if (opensInbox) navigate("inbox");
  }, [opensInbox, navigate]);
}

function MemberPages({ member }: { member: Member }) {
  const { t } = useI18n();
  const waitingCount = useInbox(member).entries.length;
  const pageValues = pageValuesByRole[member.role];
  useInboxOpenedOnArrival(waitingCount, pageValues);
  const labelOf = (page: PageValue) =>
    page === "inbox" && waitingCount > 0 ? t("page.inboxCount", { count: waitingCount }) : t(`page.${page}`);
  const pageItems = pageValues.map((page) => ({
    value: page,
    label: labelOf(page),
    content: createElement(pageByValue[page]),
  }));

  return (
    <Pages
      key={member.id}
      items={pageItems}
      defaultValue={defaultPageByRole[member.role]}
      onUnknownRoute={ignoreUnknownRoute}
    />
  );
}

function CurrentMemberPages() {
  const member = useCurrentMember();
  return member ? <MemberPages member={member} /> : null;
}

function GroupApp() {
  const { t } = useI18n();
  const isAdminDevice = useIsAdminDevice();
  useSettle(isAdminDevice);
  useIdeaConversion(useCurrentMember()?.id);
  useGroupNameFromSettings();

  return (
    <AppShell
      logo={
        <Unit as="span" className="font-heading font-semibold max-sm:hidden">
          {t("app.title")}
        </Unit>
      }
      headerActions={<GroupHeaderActions />}
      showThemeSwitcher
      showSettings
    >
      <MemberGate loading={<Loading />}>
        <CurrentMemberPages />
      </MemberGate>
    </AppShell>
  );
}

export function App() {
  return (
    <GroupSession loading={<Loading />}>
      <GroupApp />
    </GroupSession>
  );
}
