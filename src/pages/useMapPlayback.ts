import { useEffect, useState } from "react";
import { marchPreviewOf, type KingdomMap, type MarchOrder } from "../derived/derived";

export type MapPlaybackKind = "preview" | "replay";

interface Playback {
  kind: MapPlaybackKind;
  hourlyMaps: readonly KingdomMap[];
  index: number;
}

interface PlaybackPace {
  hourOnScreenMs: number;
  maxChangeSeconds: number;
}

const paceByKind: Record<MapPlaybackKind, PlaybackPace> = {
  preview: { hourOnScreenMs: 1000, maxChangeSeconds: 0.8 },
  replay: { hourOnScreenMs: 500, maxChangeSeconds: 0.4 },
};

const hoursFromNowByKind: Record<MapPlaybackKind, (playback: Playback) => number> = {
  preview: ({ index }) => index + 1,
  replay: ({ index, hourlyMaps }) => index - hourlyMaps.length,
};

function playbackAnHourLater(playback: Playback): Playback | undefined {
  const index = playback.index + 1;
  return index < playback.hourlyMaps.length ? { ...playback, index } : undefined;
}

interface MapPlaybackInputs {
  map: KingdomMap;
  pastMaps: (() => readonly KingdomMap[]) | undefined;
  memberId: string;
  unsentOrder: MarchOrder | undefined;
  currentTime: () => Date;
}

export function useMapPlayback({ map, pastMaps, memberId, unsentOrder, currentTime }: MapPlaybackInputs) {
  const [playback, setPlayback] = useState<Playback>();
  const mapsByKind: Record<MapPlaybackKind, () => readonly KingdomMap[]> = {
    preview: () => marchPreviewOf(map, memberId, currentTime(), unsentOrder),
    replay: () => pastMaps?.() ?? [],
  };
  const stop = () => setPlayback(undefined);
  const play = (kind: MapPlaybackKind) => setPlayback({ kind, hourlyMaps: mapsByKind[kind](), index: 0 });

  useEffect(stop, [map, memberId, unsentOrder]);
  useEffect(() => {
    if (!playback) return;
    const timeout = setTimeout(() => setPlayback(playbackAnHourLater(playback)), paceByKind[playback.kind].hourOnScreenMs);
    return () => clearTimeout(timeout);
  }, [playback]);

  return {
    kind: playback?.kind,
    hoursFromNow: playback && hoursFromNowByKind[playback.kind](playback),
    shownMap: playback?.hourlyMaps[playback.index],
    maxChangeSeconds: playback && paceByKind[playback.kind].maxChangeSeconds,
    toggle: (kind: MapPlaybackKind) => (playback?.kind === kind ? stop() : play(kind)),
    stop,
  };
}
