import { List, ListChecks, type LucideIcon } from "lucide-react";
import { Body, Box, HoverCard, Icon, Unit } from "@levkobe/c7one-dev";
import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import { useI18n } from "../i18n/i18n";
import { LabelledIcon } from "./LabelledIcon";

const textListKinds = ["examples", "steps"] as const;
type TextListKind = (typeof textListKinds)[number];

export type ItemWithTextLists = Partial<Record<TextListKind, readonly string[]>>;

const iconByTextListKind: Record<TextListKind, LucideIcon> = { examples: List, steps: ListChecks };

interface TextListProps {
  kind: TextListKind;
  items: readonly string[];
}

function filledTextListsOf(item: ItemWithTextLists): TextListProps[] {
  return textListKinds.flatMap((kind) => {
    const items = item[kind] ?? [];
    return items.length > 0 ? [{ kind, items }] : [];
  });
}

function TextList({ kind, items }: TextListProps) {
  const { t } = useI18n();
  return (
    <Box flow="column" className="gap-1">
      <Body className="font-heading">{t(`item.${kind}`)}</Body>
      <Box as="ul" flow="column" className="list-disc gap-0.5 pl-5">
        {items.map((text, index) => (
          <Unit as="li" key={index} className="text-sm">
            {text}
          </Unit>
        ))}
      </Box>
    </Box>
  );
}

export function ItemTextLists({ item }: { item: ItemWithTextLists }) {
  return filledTextListsOf(item).map((list) => <TextList key={list.kind} {...list} />);
}

function TextListMark(list: TextListProps) {
  const { t } = useI18n();
  return (
    <HoverCard
      trigger={<LabelledIcon icon={iconByTextListKind[list.kind]} label={t(`item.${list.kind}`)} className="text-fg-muted" />}
      content={<TextList {...list} />}
    />
  );
}

export function ItemTextListMarks({ item }: { item: ItemWithTextLists }) {
  return filledTextListsOf(item).map((list) => <TextListMark key={list.kind} {...list} />);
}

function TextListRimMarker(list: TextListProps) {
  const { t } = useI18n();
  return (
    <HoverCard
      trigger={
        <TreeNodeRimBadge variant="neutral" aria-label={t(`item.${list.kind}`)}>
          <Icon icon={iconByTextListKind[list.kind]} className="size-3" />
        </TreeNodeRimBadge>
      }
      content={<TextList {...list} />}
    />
  );
}

export function textListRimMarkers(item: ItemWithTextLists) {
  return filledTextListsOf(item).map((list) => <TextListRimMarker key={list.kind} {...list} />);
}
