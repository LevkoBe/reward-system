import { createElement } from "react";
import { AppShell, Box, Pages, Unit } from "@levkobe/c7one-dev";
import { useI18n } from "./i18n/i18n";
import { pageByValue, pageValuesByRole } from "./pages/pages";
import { GroupSession, GroupSwitch, ProfileSwitch, useCurrentMember } from "./session/session";

function Loading() {
  const { t } = useI18n();
  return (
    <Box width="fill" height="fill" className="c7-center text-fg-muted">
      {t("app.loading")}
    </Box>
  );
}

function ignoreUnknownRoute() {}

function GroupApp() {
  const { t } = useI18n();
  const member = useCurrentMember();
  if (!member) return <Loading />;
  const pageItems = pageValuesByRole[member.role].map((page) => ({
    value: page,
    label: t(`page.${page}`),
    content: createElement(pageByValue[page]),
  }));
  return (
    <AppShell
      logo={<Unit as="span" className="font-heading font-semibold max-sm:hidden">{t("app.title")}</Unit>}
      headerActions={
        <>
          <GroupSwitch />
          <ProfileSwitch />
        </>
      }
      showSettings
    >
      <Pages key={member.id} items={pageItems} onUnknownRoute={ignoreUnknownRoute} />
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
