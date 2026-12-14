import { useMemo } from "react";
import { Tag } from "lucide-react";
import { Icon, MultiSelect } from "@levkobe/c7one-dev";
import { useItemsInView } from "../commands/commands";
import { tagsOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { tagColor } from "../look/look";
import type { Side } from "../rules/rules";
import { itemTableBySide } from "./catalogFields";

interface TagMultiSelectProps {
  side: Side;
  memberId: string;
  values: readonly string[];
  onValuesChange: (tags: string[]) => void;
}

export function TagMultiSelect({ side, memberId, values, onValuesChange }: TagMultiSelectProps) {
  const { t } = useI18n();
  const taggedRows = useItemsInView(itemTableBySide[side], memberId);
  const tagItems = useMemo(
    () =>
      tagsOf(taggedRows).map((tag) => ({
        value: tag,
        label: tag,
        icon: <Icon icon={Tag} style={{ color: tagColor(tag) }} className="size-4" />,
      })),
    [taggedRows],
  );
  return (
    <MultiSelect
      aria-label={t("filter.tag")}
      emptyLabel={t("filter.allTags")}
      items={tagItems}
      values={values}
      onValuesChange={onValuesChange}
      disabled={tagItems.length === 0}
      width="40-"
    />
  );
}
