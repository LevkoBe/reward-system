import { Input, type Size } from "@levkobe/c7one-dev";

interface CountInputProps {
  id?: string;
  "aria-label"?: string;
  width?: Size;
  className?: string;
  count: number;
  onCountChange: (count: number) => void;
}

function wholeCountOf(text: string): number {
  return Math.max(0, Math.floor(Number(text)));
}

export function CountInput({ width = 20, count, onCountChange, ...inputProps }: CountInputProps) {
  return (
    <Input
      {...inputProps}
      type="number"
      min={0}
      step={1}
      width={width}
      value={count}
      onFocus={(event) => event.target.select()}
      onChange={(event) => onCountChange(wholeCountOf(event.target.value))}
    />
  );
}
