import { useState, type ComponentType } from "react";
import {
  Body,
  Box,
  Button,
  Form,
  Select,
  Surface,
  type FormEntries,
  type FormItem,
} from "@levkobe/c7one-dev";
import {
  createGroupSpreadsheet,
  SignInButton,
  useConnection,
} from "@levkobe/c7one-dev/data-sheets";
import { seedLocaleOf, seedLocales, useI18n } from "../i18n/i18n";
import { deedPacks, rewardPacks, type SeedPack } from "../seed/seed";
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

const seedPacks: readonly SeedPack<unknown>[] = [...deedPacks, ...rewardPacks];

function packFieldNameOf(pack: SeedPack<unknown>): string {
  return `pack:${pack.id}`;
}

function setupOf(values: Record<string, unknown>): GroupSetup {
  const packIds = seedPacks.filter((pack) => values[packFieldNameOf(pack)] === true).map(({ id }) => id);
  return { ...(values as Omit<GroupSetup, "packIds">), packIds };
}

function usePackGroups(): FormEntries {
  const { t, locale } = useI18n();
  const seedLocale = seedLocaleOf(locale);
  const packCheckboxesOf = (packs: readonly SeedPack<unknown>[]) =>
    packs.map((pack) => ({
      name: packFieldNameOf(pack),
      type: "checkbox" as const,
      label: pack.title[seedLocale],
      props: { defaultChecked: true },
    }));
  return [
    { label: t("firstRun.deedPacks"), items: packCheckboxesOf(deedPacks) },
    { label: t("firstRun.rewardPacks"), items: packCheckboxesOf(rewardPacks) },
  ];
}

function useSetupItems(extraItems: readonly FormItem[] = []): FormEntries {
  const { t, locale } = useI18n();
  const packGroups = usePackGroups();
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
      props: { items: languageItems, defaultValue: seedLocaleOf(locale) },
    },
    { name: "adminName", label: t("firstRun.adminName"), validate: true },
    {
      name: "playerNames",
      type: "textarea",
      label: t("firstRun.playerNames"),
      description: t("firstRun.playerNamesHint"),
    },
    ...extraItems,
    ...packGroups,
  ];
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
      items={useSetupItems([pinItem])}
      submit={t("firstRun.create")}
      onSubmit={(values) => {
        createGroup(setupOf(values), place);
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
        onSubmit={(values) => void create(setupOf(values))}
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
        height="100%-"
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
