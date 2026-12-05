import { Box, Button, Form, Surface } from "@levkobe/c7one-dev";
import { seedLocales, useI18n, type SeedLocale } from "../i18n/i18n";
import { useGroupCreation, type GroupSetup } from "./useGroupCreation";

interface NewGroupFormProps {
  storageKey: string;
  onCreated: () => void;
  onCancel?: () => void;
}

function asSeedLocale(locale: string): SeedLocale {
  return seedLocales.find((seedLocale) => seedLocale === locale) ?? "en";
}

function GroupSetupForm({ storageKey, onCreated, onCancel }: NewGroupFormProps) {
  const { t, locale } = useI18n();
  const createGroup = useGroupCreation(storageKey);
  const languageItems = seedLocales.map((seedLocale) => ({ value: seedLocale, label: t(`language.${seedLocale}`) }));
  return (
    <Surface elevated width="fill<32rem" title={t("firstRun.title")} description={t("firstRun.description")}>
      <Form
        items={[
          { name: "groupName", label: t("firstRun.groupName"), validate: true },
          {
            name: "seedLanguage",
            type: "select",
            label: t("firstRun.seedLanguage"),
            description: t("firstRun.seedLanguageHint"),
            props: { items: languageItems, defaultValue: asSeedLocale(locale) },
          },
          { name: "adminName", label: t("firstRun.adminName"), validate: true },
          { name: "adminPin", type: "password", label: t("firstRun.adminPin"), description: t("firstRun.adminPinHint") },
          {
            name: "playerNames",
            type: "textarea",
            label: t("firstRun.playerNames"),
            description: t("firstRun.playerNamesHint"),
          },
        ]}
        submit={t("firstRun.create")}
        onSubmit={(values) => {
          createGroup(values as GroupSetup);
          onCreated();
        }}
      />
      {onCancel && (
        <Button variant="ghost" onClick={onCancel}>
          {t("firstRun.cancel")}
        </Button>
      )}
    </Surface>
  );
}

export function NewGroupForm(props: NewGroupFormProps) {
  return (
    <Box width="fill" height="fill" className="c7-center p-4">
      <GroupSetupForm {...props} />
    </Box>
  );
}
