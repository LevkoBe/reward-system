import type { LucideIcon } from "lucide-react";
import { Badge, Icon, Quantity, type Tone } from "@levkobe/c7one-dev";

interface IconBadgeProps {
  icon: LucideIcon;
  label: string;
  variant: Tone;
  count?: number;
}

export function IconBadge({ icon, label, variant, count }: IconBadgeProps) {
  if (count === undefined) {
    return (
      <Badge variant={variant} role="img" title={label} aria-label={label} className="c7-center px-1">
        <Icon icon={icon} className="size-3" />
      </Badge>
    );
  }
  return (
    <Badge variant={variant} title={label} aria-label={label}>
      <Quantity amount={count} unit={<Icon icon={icon} className="size-3" />} />
    </Badge>
  );
}
