import { useMemo } from "react";
import { useRows, type Deed } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useMemberNameById } from "./useMemberNameById";

export function useDeedChoiceItems(savedDeedIds: readonly string[]) {
  const { t, locale } = useI18n();
  const deeds = useRows("deeds");
  const memberNameById = useMemberNameById();
  return useMemo(() => {
    const sectionNameOf = ({ ownerId }: Deed) => memberNameById.get(ownerId ?? "") ?? t("store.common");
    return deeds
      .filter((deed) => !deed.archived || savedDeedIds.includes(deed.id))
      .map((deed) => ({ value: deed.id, label: `${deed.name} · ${sectionNameOf(deed)}` }))
      .sort((left, right) => left.label.localeCompare(right.label, locale));
  }, [deeds, memberNameById, savedDeedIds, t, locale]);
}
