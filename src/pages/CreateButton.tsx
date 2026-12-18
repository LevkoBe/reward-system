import type { LucideIcon } from "lucide-react";
import { Button } from "@levkobe/c7one-dev";

export function CreateButton({ icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <Button variant="secondary" size="sm" icon={icon} onClick={onClick}>
      {label}
    </Button>
  );
}
