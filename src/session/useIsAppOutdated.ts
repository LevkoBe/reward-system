import { useEffect, useState } from "react";

const checkIntervalMs = 60_000;
const appScriptSelector = `script[type="module"][src^="${import.meta.env.BASE_URL}"]`;

function appScriptSourceIn(page: Document): string | null | undefined {
  return page.querySelector(appScriptSelector)?.getAttribute("src");
}

async function publishedPage(): Promise<Document | undefined> {
  try {
    const response = await fetch(import.meta.env.BASE_URL, { cache: "no-store" });
    return response.ok ? new DOMParser().parseFromString(await response.text(), "text/html") : undefined;
  } catch {
    return undefined;
  }
}

async function isNewerAppPublished(): Promise<boolean> {
  const page = await publishedPage();
  const publishedSource = page && appScriptSourceIn(page);
  const runningSource = appScriptSourceIn(document);
  return Boolean(publishedSource && runningSource && publishedSource !== runningSource);
}

export function useIsAppOutdated(): boolean {
  const [isOutdated, setIsOutdated] = useState(false);
  useEffect(() => {
    if (isOutdated) return;
    const check = async () => {
      if (await isNewerAppPublished()) setIsOutdated(true);
    };
    void check();
    const timer = setInterval(check, checkIntervalMs);
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [isOutdated]);
  return isOutdated;
}
