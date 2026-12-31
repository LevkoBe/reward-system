import { createElement, useEffect, useState } from "react";
import { AppShell, Pages, Unit, useHashRoute } from "@levkobe/c7one-dev";
import { useAutoSubmit, useIdeaConversion, useKingdomUpkeep, useSettle } from "./commands/commands";
import { useHasLoadedOnce, type Member } from "./data/data";
import { useI18n } from "./i18n/i18n";
import type { Role } from "./rules/rules";
import {
  defaultPageByRole,
  InboxContext,
  Loading,
  NewNoticesDialog,
  NewRewardsDialog,
  pageByValue,
  pageValuesByRole,
  useInbox,
  type PageValue,
} from "./pages/pages";
import {
  GroupHeaderActions,
  GroupHeaderControls,
  GroupSession,
  GroupTransferShortcuts,
  LatestAppGate,
  MemberGate,
  useCurrentMember,
  useGroupNameFromSettings,
  useIsAdminDevice,
  useLookTitles,
} from "./session/session";

function ignoreUnknownRoute() {}

function arrivalPageOf(waitingCount: number, routePath: string, role: Role): PageValue | undefined {
  if (waitingCount > 0 && pageValuesByRole[role].includes("inbox")) return "inbox";
  if (routePath === "inbox") return defaultPageByRole[role];
  return undefined;
}

interface ArrivalDecision {
  page: PageValue | undefined;
}

function useArrivalPage(waitingCount: number, role: Role) {
  const [routePath, navigate] = useHashRoute();
  const hasLoadedOnce = useHasLoadedOnce();
  const [arrival, setArrival] = useState<ArrivalDecision>();
  if (hasLoadedOnce && !arrival) setArrival({ page: arrivalPageOf(waitingCount, routePath, role) });
  useEffect(() => {
    if (arrival?.page) navigate(arrival.page);
  }, [arrival, navigate]);
}

function MemberPages({ member }: { member: Member }) {
  const { t } = useI18n();
  const inbox = useInbox(member);
  const waitingCount = inbox.entries.length;
  useArrivalPage(waitingCount, member.role);
  const labelOf = (page: PageValue) =>
    page === "inbox" && waitingCount > 0 ? t("page.inboxCount", { count: waitingCount }) : t(`page.${page}`);
  const pageItems = pageValuesByRole[member.role].map((page) => ({
    value: page,
    label: labelOf(page),
    content: createElement(pageByValue[page]),
  }));

  return (
    <InboxContext.Provider value={inbox}>
      <Pages
        items={pageItems}
        defaultValue={defaultPageByRole[member.role]}
        onUnknownRoute={ignoreUnknownRoute}
      />
      <NewRewardsDialog memberId={member.id} />
      <NewNoticesDialog viewer={member} />
    </InboxContext.Provider>
  );
}

function CurrentMemberPages() {
  const member = useCurrentMember();
  if (!member) return null;
  return (
    <>
      <MemberPages key={member.id} member={member} />
      <GroupTransferShortcuts member={member} />
    </>
  );
}

function GroupApp() {
  const { t } = useI18n();
  const lookTitles = useLookTitles();
  const isAdminDevice = useIsAdminDevice();
  useSettle(isAdminDevice);
  useKingdomUpkeep(isAdminDevice);
  const currentMemberId = useCurrentMember()?.id;
  useIdeaConversion(currentMemberId);
  useAutoSubmit(currentMemberId);
  useGroupNameFromSettings();

  return (
    <AppShell
      logo={
        <Unit as="span" className="font-heading font-semibold max-sm:hidden">
          {t("app.title")}
        </Unit>
      }
      headerControls={<GroupHeaderControls />}
      headerActions={<GroupHeaderActions />}
      showThemeSwitcher
      showSettings
      settingsTitleByCollection={lookTitles}
    >
      <MemberGate loading={<Loading />}>
        <CurrentMemberPages />
      </MemberGate>
    </AppShell>
  );
}

export function App() {
  return (
    <LatestAppGate>
      <GroupSession loading={<Loading />}>
        <GroupApp />
      </GroupSession>
    </LatestAppGate>
  );
}
