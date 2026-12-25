import type { TransferGroup, TransferPart, TransferSource } from "@levkobe/c7one-dev";
import { useMentorEdit } from "../commands/commands";
import { useReadEveryTable, useRows, useTable, useTableCopies, type Member } from "../data/data";
import { isMentor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CatalogImporter } from "./CatalogImporter";
import { achievementItemsOf, deedNodesOf, fileCategoriesOf, rewardNodesOf, type FileItem } from "./catalogNodes";
import { copyProgress, isProgressOfGroup, progressPartNames, restoreProgress, type TableCopies } from "./progressCopy";
import { useCatalogRows } from "./useCatalogRows";

function useCatalogParts(member: Member): TransferPart[] {
  const { t } = useI18n();
  const { categories, achievements, ownDeeds, storeDeeds, rewards } = useCatalogRows(member.id);
  const readEveryTable = useReadEveryTable();
  const onMentorUpdate = useMentorEdit();
  const tables = {
    categories: useTable("categories"),
    deeds: useTable("deeds"),
    rewards: useTable("rewards"),
    achievements: useTable("achievements"),
  };
  const newImporter = () => new CatalogImporter({ tables, rows: readEveryTable(), member, onMentorUpdate });
  const uncategorizedLabel = t("category.uncategorized");
  const deedPart = (name: "own" | "store", deeds: typeof ownDeeds): TransferSource => ({
    name,
    label: t(`transferPart.deeds.${name}`),
    read: () => deedNodesOf(deeds, categories, uncategorizedLabel),
    write: ({ nodes }) => newImporter().importDeeds(fileCategoriesOf(nodes)),
  });
  return [
    {
      name: "reward-system:deeds",
      label: t("transferPart.deeds"),
      parts: [deedPart("own", ownDeeds), deedPart("store", storeDeeds)],
    },
    {
      name: "reward-system:achievements",
      label: t("transferPart.achievements"),
      read: () => achievementItemsOf(achievements),
      write: ({ content }) => newImporter().importAchievements(content as FileItem[]),
    },
    {
      name: "reward-system:rewards",
      label: t("transferPart.rewards"),
      read: () => rewardNodesOf(rewards, categories, achievements, uncategorizedLabel),
      write: ({ nodes }) => newImporter().importRewards(fileCategoriesOf(nodes)),
    },
  ];
}

function useProgressPart(member: Member): TransferGroup {
  const { t } = useI18n();
  const readEveryTable = useReadEveryTable();
  const tableCopies = useTableCopies() as TableCopies;
  const groupId = useRows("settings")[0]?.id ?? "";
  return {
    name: "reward-system:progress",
    label: t("transferPart.progress"),
    problemOf: (node) => {
      if (!isMentor(member)) return t("transferPart.progress.onlyAdmin");
      return isProgressOfGroup(node, groupId) ? undefined : t("transferPart.progress.otherGroup");
    },
    parts: progressPartNames.map((name) => ({
      name,
      label: t(`transferPart.progress.${name}`),
      read: () => copyProgress(name, tableCopies, readEveryTable(), groupId),
      write: (chosen) => restoreProgress(name, tableCopies, readEveryTable(), chosen),
    })),
  };
}

export function useGroupTransferParts(member: Member): TransferPart[] {
  return [...useCatalogParts(member), useProgressPart(member)];
}
