import { Dices, Eraser, Shield, Swords } from "lucide-react";
import { Body, Box, Button, Icon } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { LabelHiddenOnPhones } from "./LabelHiddenOnPhones";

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
        <Button variant="secondary" size="sm" title={t("kingdom.randomHome")} onClick={onRandomHome}>
          <Icon icon={Dices} />
          <LabelHiddenOnPhones>{t("kingdom.randomHome")}</LabelHiddenOnPhones>
        </Button>
      </Box>
    );
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <Body className="text-sm text-fg-muted max-sm:hidden">{t("kingdom.planHint")}</Body>
      <Button size="sm" disabled={!hasDraft} title={t("kingdom.march")} onClick={onMarch}>
        <Icon icon={Swords} />
        <LabelHiddenOnPhones>{t("kingdom.march")}</LabelHiddenOnPhones>
      </Button>
      <Button variant="secondary" size="sm" disabled={!hasDraft} title={t("kingdom.clearDraft")} onClick={onClearDraft}>
        <Icon icon={Eraser} />
        <LabelHiddenOnPhones>{t("kingdom.clearDraft")}</LabelHiddenOnPhones>
      </Button>
      <Button variant="secondary" size="sm" title={t("kingdom.hold")} onClick={onHold}>
        <Icon icon={Shield} />
        <LabelHiddenOnPhones>{t("kingdom.hold")}</LabelHiddenOnPhones>
      </Button>
    </Box>
  );
}
