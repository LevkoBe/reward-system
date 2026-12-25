import { Eye, EyeOff } from "lucide-react";
import { Box, cn, IconButton, Unit } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { previewHourCount } from "../rules/rules";

interface MarchPreviewButtonProps {
  hour: number | undefined;
  disabled: boolean;
  onToggle: () => void;
}

export function MarchPreviewButton({ hour, disabled, onToggle }: MarchPreviewButtonProps) {
  const { t } = useI18n();
  const isPlaying = hour !== undefined;
  return (
    <Box flow="row" className="inline-flex c7-align gap-1">
      <IconButton
        icon={isPlaying ? EyeOff : Eye}
        label={t(isPlaying ? "kingdom.preview.stop" : "kingdom.preview.play", { count: previewHourCount })}
        aria-pressed={isPlaying}
        disabled={disabled}
        onClick={onToggle}
      />
      <Unit as="span" className={cn("text-sm text-fg-muted tabular-nums", !isPlaying && "invisible")}>
        {t("kingdom.preview.hour", { count: hour ?? previewHourCount })}
      </Unit>
    </Box>
  );
}
