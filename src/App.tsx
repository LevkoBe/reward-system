import { createElement } from "react";
import { AppShell, Pages, Unit } from "@levkobe/c7one-dev";
import { useIdeaConversion, useSettle } from "./commands/commands";
import type { Member } from "./data/data";
import { useI18n } from "./i18n/i18n";
import { defaultPageByRole, Loading, pageByValue, pageValuesByRole } from "./pages/pages";
import {
  GroupHeaderActions,
  GroupSession,
  MemberGate,
  useCurrentMember,
  useGroupNameFromSettings,
  useIsAdminDevice,
} from "./session/session";


function ignoreUnknownRoute() {}

function MemberPages({ member }: { member: Member }) {
  const { t } = useI18n();
  const pageItems = pageValuesByRole[member.role].map((page) => ({
    value: page,
    label: t(`page.${page}`),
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
