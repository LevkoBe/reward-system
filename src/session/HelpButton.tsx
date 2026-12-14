import { lazy, Suspense, useEffect, useState } from "react";
import { CircleHelp } from "lucide-react";
import { IconButton, Modal, Spinner } from "@levkobe/c7one-dev";
import { seedLocaleOf, useI18n, type SeedLocale } from "../i18n/i18n";
import type { Role } from "../rules/rules";
import { useCurrentMember } from "./useCurrentMember";

const Markdown = lazy(() => import("@levkobe/c7one-dev/markdown").then(({ Markdown }) => ({ default: Markdown })));

const helpTextLoaderByPath = import.meta.glob<string>("../help/*/*.md", { query: "?raw", import: "default" });

const helpFileNamesByRole: Record<Role, readonly string[]> = {
  admin: ["basics", "admin", "rules"],
  player: ["basics", "player", "rules"],
  npc: ["basics", "player", "rules"],
};

async function helpTextFor(role: Role, locale: SeedLocale): Promise<string> {
  const loaders = helpFileNamesByRole[role].map((fileName) => helpTextLoaderByPath[`../help/${locale}/${fileName}.md`]);
  const texts = await Promise.all(loaders.map((load) => load()));
  return texts.join("\n\n");
}

function useHelpText(role: Role, locale: SeedLocale): string | undefined {
  const [loaded, setLoaded] = useState<{ key: string; text: string }>();
  const key = `${role}:${locale}`;
  useEffect(() => {
    let isCurrent = true;
    void helpTextFor(role, locale).then((text) => isCurrent && setLoaded({ key, text }));
    return () => {
      isCurrent = false;
    };
  }, [role, locale, key]);
  return loaded?.key === key ? loaded.text : undefined;
}

function HelpContent({ role }: { role: Role }) {
  const { locale } = useI18n();
  const text = useHelpText(role, seedLocaleOf(locale));
  if (text === undefined) return <Spinner />;
  return (
    <Suspense fallback={<Spinner />}>
      <Markdown>{text}</Markdown>
    </Suspense>
  );
}

export function HelpButton() {
  const { t } = useI18n();
  const member = useCurrentMember();
  const [isOpen, setIsOpen] = useState(false);
  if (!member) return null;
  return (
    <>
      <IconButton icon={CircleHelp} label={t("help.open")} onClick={() => setIsOpen(true)} />
      <Modal open={isOpen} onOpenChange={setIsOpen} title={t("help.title")} maxHeight="90vh" className="overflow-y-auto">
        {isOpen && <HelpContent role={member.role} />}
      </Modal>
    </>
  );
}
