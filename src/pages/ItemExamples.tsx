import { List } from "lucide-react";
import { Body, Box, HoverCard, Icon, Unit } from "@levkobe/c7one-dev";
import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import { useI18n } from "../i18n/i18n";

export function ExamplesList({ examples }: { examples: readonly string[] }) {
  const { t } = useI18n();
  return (
    <Box flow="column" className="gap-1">
      <Body className="font-heading">{t("item.examples")}</Body>
      <Box as="ul" flow="column" className="list-disc gap-0.5 pl-5">
        {examples.map((example, index) => (
          <Unit as="li" key={index} className="text-sm">
            {example}
          </Unit>
        ))}
      </Box>
    </Box>
  );
}

export function ExamplesMark({ examples = [] }: { examples?: readonly string[] }) {
  const { t } = useI18n();
  if (examples.length === 0) return null;
  return (
    <HoverCard
      trigger={
        <Unit as="span" role="img" aria-label={t("item.examples")} className="inline-flex text-fg-muted">
          <Icon icon={List} className="size-3.5" />
        </Unit>
      }
      content={<ExamplesList examples={examples} />}
    />
  );
}

export function ExamplesRimMarker({ examples }: { examples: readonly string[] }) {
  const { t } = useI18n();
  return (
    <HoverCard
      trigger={
        <TreeNodeRimBadge variant="neutral" aria-label={t("item.examples")}>
          <Icon icon={List} className="size-3" />
        </TreeNodeRimBadge>
      }
      content={<ExamplesList examples={examples} />}
    />
  );
}

export function examplesRimMarkers(examples: readonly string[] = []) {
  return examples.length > 0 ? [<ExamplesRimMarker key="examples" examples={examples} />] : [];
}
