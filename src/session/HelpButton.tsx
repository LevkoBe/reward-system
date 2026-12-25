import { Suspense, use, useState } from "react";
import { CircleHelp } from "lucide-react";
import { IconButton, Modal, Spinner } from "@levkobe/c7one-dev";
import { seedLocaleOf, useI18n, type SeedLocale } from "../i18n/i18n";
import type { Role } from "../rules/rules";
import { useCurrentMember } from "./useCurrentMember";

const helpTextLoaderByPath = import.meta.glob<string>("../help/*/*.md", { query: "?raw", import: "default" });

const helpFileNamesByRole: Record<Role, readonly string[]> = {
  admin: ["basics", "admin", "rules"],
  player: ["basics", "player", "rules"],
  npc: ["basics", "player", "rules"],
};

async function loadHelp(role: Role, locale: SeedLocale) {
  const textLoads = helpFileNamesByRole[role].map((fileName) => helpTextLoaderByPath[`../help/${locale}/${fileName}.md`]());
  const [{ Markdown, presets }, ...texts] = await Promise.all([import("@levkobe/c7one-dev/markdown"), ...textLoads]);
  const helpPreset = { ...presets.document, tokens: { ...presets.document.tokens, "--md-measure": "100%" } };
  return { Markdown, helpPreset, text: texts.join("\n\n") };
}

const helpLoadByKey = new Map<string, ReturnType<typeof loadHelp>>();

function helpLoadOf(role: Role, locale: SeedLocale): ReturnType<typeof loadHelp> {
  const key = `${role}:${locale}`;
  if (!helpLoadByKey.has(key)) helpLoadByKey.set(key, loadHelp(role, locale));
  return helpLoadByKey.get(key)!;
}

function HelpContent({ role }: { role: Role }) {
  const { locale } = useI18n();
  const { Markdown, helpPreset, text } = use(helpLoadOf(role, seedLocaleOf(locale)));
  return (
    <Markdown showContents preset={helpPreset}>
      {text}
    </Markdown>
  );
}

export function HelpButton() {
  const { t } = useI18n();
  const member = useCurrentMember();
  const [isOpen, setIsOpen] = useState(false);
  if (!member) return null;
  return (
    <>
      <IconButton icon={CircleHelp} label={t("help.title")} onClick={() => setIsOpen(true)} />
      <Modal open={isOpen} onOpenChange={setIsOpen} title={t("help.title")} maxWidth="56rem" maxHeight="90vh">
        {isOpen && (
          <Suspense fallback={<Spinner />}>
            <HelpContent role={member.role} />
          </Suspense>
        )}
      </Modal>
    </>
  );
}
