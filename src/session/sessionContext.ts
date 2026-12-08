import { createContext, useContext } from "react";
import type { GroupKind } from "./deviceData";

export const StartNewGroupContext = createContext<(kind: GroupKind) => void>(
  () => undefined,
);

export function useStartNewGroup(): (kind: GroupKind) => void {
  return useContext(StartNewGroupContext);
}
