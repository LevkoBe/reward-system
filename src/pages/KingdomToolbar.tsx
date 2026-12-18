import { Dices, Eraser, Shield, Swords } from "lucide-react";
import { Body, Box, Button } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

interface KingdomToolbarProps {
  needsHome: boolean;
  hasLostHome: boolean;
  hasDraft: boolean;
  onRandomHome: () => void;
  onMarch: () => void;
  onHold: () => void;
  onClearDraft: () => void;
}

const toolbarClassName = "c7-align flex-wrap gap-3 px-4 py-2 sm:px-6";

export function KingdomToolbar({ needsHome, hasLostHome, hasDraft, onRandomHome, onMarch, onHold, onClearDraft }: KingdomToolbarProps) {
  const { t } = useI18n();
  if (needsHome)
    return (
      <Box flow="row" width="fill" className={toolbarClassName}>
        <Body>{t(hasLostHome ? "kingdom.homeLost" : "kingdom.chooseHome")}</Body>
        <Button variant="secondary" size="sm" icon={Dices} onClick={onRandomHome}>
          {t("kingdom.randomHome")}
        </Button>
      </Box>
    );
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <Body className="text-sm text-fg-muted max-sm:hidden">{t("kingdom.planHint")}</Body>
      <Button size="sm" disabled={!hasDraft} icon={Swords} onClick={onMarch}>
        {t("kingdom.march")}
      </Button>
      <Button variant="secondary" size="sm" disabled={!hasDraft} icon={Eraser} onClick={onClearDraft}>
        {t("kingdom.clearDraft")}
      </Button>
      <Button variant="secondary" size="sm" icon={Shield} onClick={onHold}>
        {t("kingdom.hold")}
      </Button>
    </Box>
  );
}
