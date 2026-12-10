import { createElement } from "react";
import { AppShell, Box, Pages, Unit } from "@levkobe/c7one-dev";
import { useIdeaConversion, useSettle } from "./commands/commands";
import type { Member } from "./data/data";
import { useI18n } from "./i18n/i18n";
import { pageByValue, pageValuesByRole } from "./pages/pages";
import {
  GroupHeaderActions,
  GroupSession,
  MemberGate,
  useCurrentMember,
  useGroupNameFromSettings,
  useIsAdminDevice,
} from "./session/session";

function Loading() {
  const { t } = useI18n();

  return (
    <Box width="fill" height="fill" className="c7-center text-fg-muted">
      {t("app.loading")}
    </Box>
  );
}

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
      settingsTokens={["--value-range"]}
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
