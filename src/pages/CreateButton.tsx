import { Plus } from "lucide-react";
import { Button, Icon } from "@levkobe/c7one-dev";

export function CreateButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="secondary" size="sm" onClick={onClick}>
      <Icon icon={Plus} />
      {label}
    </Button>
  );
}
