import { useId } from "react";
import { Checkbox } from "@levkobe/c7one-dev";

interface LabelledCheckboxProps {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function LabelledCheckbox({ label, checked, onCheckedChange }: LabelledCheckboxProps) {
  const id = useId();
  return <Checkbox id={id} label={label} checked={checked} onCheckedChange={(state) => onCheckedChange(state === true)} />;
}
