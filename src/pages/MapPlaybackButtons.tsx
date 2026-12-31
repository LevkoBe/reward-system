import { CircleStop, Eye, EyeOff, History, type LucideIcon } from "lucide-react";
import { Box, IconButton, Unit } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { previewHourCount, replayHourCount } from "../rules/rules";
import type { MapPlaybackKind } from "./useMapPlayback";

interface PlaybackLook {
  playIcon: LucideIcon;
  stopIcon: LucideIcon;
  hourCount: number;
}

const lookByKind: Record<MapPlaybackKind, PlaybackLook> = {
  replay: { playIcon: History, stopIcon: CircleStop, hourCount: replayHourCount },
  preview: { playIcon: Eye, stopIcon: EyeOff, hourCount: previewHourCount },
};

const playbackKinds = Object.keys(lookByKind) as MapPlaybackKind[];

interface MapPlaybackButtonsProps {
  playingKind: MapPlaybackKind | undefined;
  hoursFromNow: number | undefined;
  isAvailableByKind: Record<MapPlaybackKind, boolean>;
  onToggle: (kind: MapPlaybackKind) => void;
}

export function MapPlaybackButtons({ playingKind, hoursFromNow, isAvailableByKind, onToggle }: MapPlaybackButtonsProps) {
  const { t } = useI18n();
  return (
    <Box flow="row" className="inline-flex c7-align gap-1">
      {playbackKinds.map((kind) => {
        const { playIcon, stopIcon, hourCount } = lookByKind[kind];
        const isPlaying = kind === playingKind;
        return (
          <IconButton
            key={kind}
            icon={isPlaying ? stopIcon : playIcon}
            label={t(isPlaying ? `kingdom.${kind}.stop` : `kingdom.${kind}.play`, { count: hourCount })}
            aria-pressed={isPlaying}
            disabled={!isAvailableByKind[kind]}
            onClick={() => onToggle(kind)}
          />
        );
      })}
      <Unit as="span" className="min-w-14 text-sm text-fg-muted tabular-nums">
        {playingKind && hoursFromNow !== undefined && t(`kingdom.${playingKind}.hour`, { count: Math.abs(hoursFromNow) })}
      </Unit>
    </Box>
  );
}
