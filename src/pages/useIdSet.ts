import { useState } from "react";

export function useIdSet(initialIds: () => Iterable<string>) {
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set(initialIds()));
  const setIncluded = (id: string, isIncluded: boolean) =>
    setIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isIncluded) nextIds.add(id);
      else nextIds.delete(id);
      return nextIds;
    });
  return [ids, setIncluded] as const;
}
