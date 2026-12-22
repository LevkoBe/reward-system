import { useId, useMemo, useState } from "react";
import { Box, Checkbox, Input, Unit } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { lineMatcherOf, logLineOf } from "./logLines";
import { useLogLabels } from "./useLogLabels";
import { useLogRows } from "./useLogRows";

export function AdvancedLog() {
  const { t } = useI18n();
  const regexId = useId();
  const rows = useLogRows();
  const labels = useLogLabels();
  const [query, setQuery] = useState("");
  const [isRegex, setIsRegex] = useState(false);
  const lines = useMemo(() => rows.map((row) => logLineOf(row, labels)), [rows, labels]);
  const matcher = lineMatcherOf(query, isRegex);
  const shownLines = query === "" ? lines : lines.filter(matcher.matches);
  return (
    <Box flow="column" width="fill" className="gap-2">
      <Box flow="row" width="fill" className="items-center gap-3">
        <Input
          aria-label={t("log.filter")}
          placeholder={t("log.filter")}
          value={query}
          error={!matcher.isValid}
          onChange={(event) => setQuery(event.target.value)}
          className="font-mono"
        />
        <Checkbox id={regexId} label={t("log.regex")} checked={isRegex} onCheckedChange={(checked) => setIsRegex(checked === true)} />
      </Box>
      <Unit as="pre" data-advanced-log="" className="overflow-x-auto c7-round bg-bg-elevated p-3 font-mono text-xs leading-relaxed">
        {shownLines.length > 0 ? shownLines.join("\n") : t(lines.length > 0 ? "log.noMatchingLines" : "log.empty")}
      </Unit>
    </Box>
  );
}
