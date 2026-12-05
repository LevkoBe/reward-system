import { Box, Surface } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import type { PageValue } from "./pageValues";

export function PagePlaceholder({ page }: { page: PageValue }) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" className="p-6">
      <Surface elevated title={t(`page.${page}`)} description={t("page.placeholder")} />
    </Box>
  );
}
