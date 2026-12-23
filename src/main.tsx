import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  C7OneProvider,
  ToastProvider,
  engraved,
  stone,
} from "@levkobe/c7one-dev";
import "./index.css";
import { App } from "./App";
import { translators } from "./i18n/i18n";
import { LookCollection, lookTokens } from "./look/look";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <C7OneProvider
      defaultLocale="en"
      translators={translators}
      storageKey="reward-system-settings"
      config={{ ...stone, ...engraved }}
      tokenDefinitions={lookTokens}
      collections={[LookCollection]}
    >
      <ToastProvider>
        <App />
      </ToastProvider>
    </C7OneProvider>
  </StrictMode>,
);
