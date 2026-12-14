import type { LucideIcon } from "lucide-react";
import { cn, Icon, Unit } from "@levkobe/c7one-dev";

interface CountMarkProps {
  icon: LucideIcon;
  label: string;
  count: number;
  className?: string;
}

export function CountMark({ icon, label, count, className }: CountMarkProps) {
  return (
    <Unit as="span" title={label} aria-label={label} className={cn("inline-flex items-center gap-0.5 tabular-nums", className)}>
      <Icon icon={icon} className="size-3" />
      {count}
    </Unit>
  );
}
