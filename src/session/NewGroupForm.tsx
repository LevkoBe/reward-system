import { useState, type ComponentType } from "react";
import {
  Body,
  Box,
  Button,
  Form,
  Select,
  Surface,
  type FormItem,
} from "@levkobe/c7one-dev";
import {
  createGroupSpreadsheet,
  SignInButton,
  useConnection,
} from "@levkobe/c7one-dev/data-sheets";
import { seedLocales, useI18n, type SeedLocale } from "../i18n/i18n";
import { groupKinds, type GroupKind } from "./deviceData";
import {
  canShareGroups,
  useSheetsSource,
  type GroupPlace,
} from "./groupSource";
import { useGroupCreation, type GroupSetup } from "./useGroupCreation";

interface NewGroupFormProps {
  place: GroupPlace;
  onKindChange: (kind: GroupKind) => void;
  onCreated: () => void;
  onCancel?: () => void;
}

interface SetupFormProps {
  place: GroupPlace;
  onCreated: () => void;
}

function asSeedLocale(locale: string): SeedLocale {
  return seedLocales.find((seedLocale) => seedLocale === locale) ?? "en";
}

function useSetupItems() {
  const { t, locale } = useI18n();
  const languageItems = seedLocales.map((seedLocale) => ({
    value: seedLocale,
    label: t(`language.${seedLocale}`),
  }));
  return [
    { name: "groupName", label: t("firstRun.groupName"), validate: true },
    {
      name: "seedLanguage",
      type: "select",
      label: t("firstRun.seedLanguage"),
      description: t("firstRun.seedLanguageHint"),
      props: { items: languageItems, defaultValue: asSeedLocale(locale) },
    },
    { name: "adminName", label: t("firstRun.adminName"), validate: true },
    {
      name: "playerNames",
      type: "textarea",
      label: t("firstRun.playerNames"),
      description: t("firstRun.playerNamesHint"),
    },
  ] as const satisfies readonly FormItem[];
}

function LocalSetupForm({ place, onCreated }: SetupFormProps) {
  const { t } = useI18n();
  const createGroup = useGroupCreation();
  const pinItem = {
    name: "adminPin",
    type: "password",
    label: t("firstRun.adminPin"),
    description: t("firstRun.adminPinHint"),
  } as const satisfies FormItem;
  return (
    <Form
      items={[...useSetupItems(), pinItem]}
      submit={t("firstRun.create")}
      onSubmit={(values) => {
        createGroup(values as GroupSetup, place);
        onCreated();
      }}
    />
  );
}

function SharedSetupForm({ place, onCreated }: SetupFormProps) {
  const { t } = useI18n();
  const source = useSheetsSource();
  const { email } = useConnection();
  const createGroup = useGroupCreation();
  const items = useSetupItems();
  const [failure, setFailure] = useState<string>();

  if (!source || !email) {
    return (
      <Box flow="column" width="fill" className="gap-3">
        <Body muted>{t("firstRun.signInFirst")}</Body>
        <SignInButton />
      </Box>
    );
  }

  const create = async (setup: GroupSetup) => {
    try {
      const sheetId = await createGroupSpreadsheet(source, setup.groupName);
      createGroup(setup, { ...place, sheetId }, email);
      onCreated();
    } catch (error) {
      setFailure(t("firstRun.sharedFailed", { reason: String(error) }));
    }
  };

  return (
    <Box flow="column" width="fill" className="gap-3">
      <Form
        items={items}
        submit={t("firstRun.create")}
        onSubmit={(values) => void create(values as GroupSetup)}
      />
      {failure && <Body className="text-error">{failure}</Body>}
    </Box>
  );
}

const setupFormByKind: Record<GroupKind, ComponentType<SetupFormProps>> = {
  local: LocalSetupForm,
  shared: SharedSetupForm,
};

function KindSelect({
  kind,
  onKindChange,
}: {
  kind: GroupKind;
  onKindChange: (kind: GroupKind) => void;
}) {
  const { t } = useI18n();
  return (
    <Select
      aria-label={t("firstRun.kind")}
      items={groupKinds.map((value) => ({
        value,
        label: t(`firstRun.kind.${value}`),
      }))}
      value={kind}
      onSelect={(value) => onKindChange(value as GroupKind)}
      width="fill"
    />
  );
}

export function NewGroupForm({
  place,
  onKindChange,
  onCreated,
  onCancel,
}: NewGroupFormProps) {
  const { t } = useI18n();
  const SetupForm = setupFormByKind[place.kind];
  return (
    <Box width="fill" height="fill" className="c7-center p-4">
      <Surface
        elevated
        width="fill<32rem"
        title={t("firstRun.title")}
        description={t(`firstRun.description.${place.kind}`)}
      >
        {canShareGroups && (
          <KindSelect kind={place.kind} onKindChange={onKindChange} />
        )}
        <SetupForm place={place} onCreated={onCreated} />
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            {t("firstRun.cancel")}
          </Button>
        )}
      </Surface>
    </Box>
  );
}
