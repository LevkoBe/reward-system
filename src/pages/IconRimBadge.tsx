import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "@levkobe/c7one-dev";
import { TreeNodeRimBadge, TreeNodeRimQuantity } from "@levkobe/c7one-dev/graph";

interface IconRimBadgeProps {
  icon: LucideIcon;
  label: string;
  variant: ComponentProps<typeof TreeNodeRimBadge>["variant"];
  count?: number;
}

export function IconRimBadge({ icon, label, variant, count }: IconRimBadgeProps) {
  if (count === undefined) {
    return (
      <TreeNodeRimBadge variant={variant} title={label} aria-label={label}>
        <Icon icon={icon} className="size-3" />
      </TreeNodeRimBadge>
    );
  }
  return (
    <TreeNodeRimQuantity
      variant={variant}
      title={label}
      aria-label={label}
      amount={count}
      unit={<Icon icon={icon} className="size-2.5 shrink-0" />}
    />
  );
}
