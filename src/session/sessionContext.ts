import { createContext, useContext } from "react";

export const StartNewGroupContext = createContext<() => void>(() => undefined);

export function useStartNewGroup(): () => void {
  return useContext(StartNewGroupContext);
}
