import { cn, Icon, Unit, type IconSource, type UnitProps } from "@levkobe/c7one-dev";

type LabelledIconProps = Omit<UnitProps<"span">, "children"> & { icon: IconSource; label: string };

export function LabelledIcon({ icon, label, className, ...props }: LabelledIconProps) {
  return (
    <Unit as="span" role="img" aria-label={label} title={label} {...props} className={cn("inline-flex", className)}>
      <Icon icon={icon} className="size-3.5" />
    </Unit>
  );
}
