import { Icon, Unit } from "@levkobe/c7one-dev";
import { Hourglass } from "lucide-react";
import type { Deed } from "../data/data";
import { useEstimateText } from "./estimateText";

export function EstimateMark({ deed }: { deed: Pick<Deed, "estimate"> }) {
  const estimate = useEstimateText(deed);
  if (!estimate) return null;
  return (
    <Unit as="span" title={estimate} className="inline-flex items-center gap-1 text-fg-muted">
      <Icon icon={Hourglass} className="size-3.5" />
      {estimate}
    </Unit>
  );
}
