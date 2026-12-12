import { useEffect, useState } from "react";
import { useDataStatus } from "./groupData";

export function useHasLoadedOnce(): boolean {
  const status = useDataStatus();
  const [hasLoaded, setHasLoaded] = useState(status !== "syncing");
  useEffect(() => {
    if (status !== "syncing") setHasLoaded(true);
  }, [status]);
  return hasLoaded;
}
