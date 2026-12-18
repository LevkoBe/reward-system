import { Unit } from "@levkobe/c7one-dev";

export function LabelHiddenOnPhones({ children }: { children: string }) {
  return (
    <Unit as="span" className="max-sm:sr-only">
      {children}
    </Unit>
  );
}
