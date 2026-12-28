import type { ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { Body, Box, Button, Surface } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useIsAppOutdated } from "./useIsAppOutdated";

function ReloadPrompt() {
  const { t } = useI18n();
  return (
    <Box width="fill" height="100dvh" className="c7-center p-4">
      <Surface elevated width="fill<28rem" height="100%-" title={t("outdated.title")}>
        <Body muted>{t("outdated.description")}</Body>
        <Button icon={RefreshCw} onClick={() => window.location.reload()}>
          {t("outdated.reload")}
        </Button>
      </Surface>
    </Box>
  );
}

export function LatestAppGate({ children }: { children: ReactNode }) {
  return useIsAppOutdated() ? <ReloadPrompt /> : children;
}
