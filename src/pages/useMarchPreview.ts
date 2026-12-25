import { useEffect, useState } from "react";
import { marchPreviewOf, type KingdomMap, type MarchOrder } from "../derived/derived";

interface Playback {
  hourlyMaps: readonly KingdomMap[];
  hour: number;
}

const hourOnScreenMs = 1000;

function playbackAnHourLater({ hourlyMaps, hour }: Playback): Playback | undefined {
  return hour < hourlyMaps.length ? { hourlyMaps, hour: hour + 1 } : undefined;
}

export function useMarchPreview(map: KingdomMap, memberId: string, unsentOrder: MarchOrder | undefined, currentTime: () => Date) {
  const [playback, setPlayback] = useState<Playback>();
  const stop = () => setPlayback(undefined);
  const play = () => setPlayback({ hourlyMaps: marchPreviewOf(map, memberId, currentTime(), unsentOrder), hour: 1 });

  useEffect(stop, [map, memberId, unsentOrder]);
  useEffect(() => {
    if (!playback) return;
    const timeout = setTimeout(() => setPlayback(playbackAnHourLater(playback)), hourOnScreenMs);
    return () => clearTimeout(timeout);
  }, [playback]);

  return {
    hour: playback?.hour,
    shownMap: playback?.hourlyMaps[playback.hour - 1],
    toggle: playback ? stop : play,
    stop,
  };
}
