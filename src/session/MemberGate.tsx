import type { ReactNode } from "react";
import { Body, Box, Surface } from "@levkobe/c7one-dev";
import { SignInButton } from "@levkobe/c7one-dev/data-sheets";
import { useDataStatus } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useSignedInEmail } from "./groupSource";
import { useCurrentMember } from "./useCurrentMember";

function SignInPrompt({ email }: { email: string | undefined }) {
  const { t } = useI18n();
  return (
    <Box width="fill" height="fill" className="c7-center p-4">
      <Surface elevated width="fill<28rem" height="100%-" title={t("join.title")}>
        <Body muted>
          {email ? t("join.notMember", { email }) : t("join.signIn")}
        </Body>
        <SignInButton />
      </Surface>
    </Box>
  );
}

export function MemberGate({
  loading,
  children,
}: {
  loading: ReactNode;
  children: ReactNode;
}) {
  const member = useCurrentMember();
  const email = useSignedInEmail();
  const status = useDataStatus();
  if (member) return children;
  if (status === "syncing") return loading;
  return <SignInPrompt email={email} />;
}
