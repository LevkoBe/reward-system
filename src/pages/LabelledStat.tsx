import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { HoverCard, Icon, Item, labelHiddenOnPhones, Unit } from "@levkobe/c7one-dev";

interface LabelledStatProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}

export function LabelledStat({ icon, label, value }: LabelledStatProps) {
  const iconWithLabelCard = (
    <HoverCard
      trigger={
        <Unit as="span" aria-label={label} className="inline-flex">
          <Icon icon={icon} />
        </Unit>
      }
      content={label}
    />
  );
  return (
    <Item icon={iconWithLabelCard} trailing={value}>
      <Unit as="span" className={labelHiddenOnPhones}>
        {label}
      </Unit>
    </Item>
  );
}
