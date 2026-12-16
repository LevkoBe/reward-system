import type { ReactNode } from "react";
import { Box, Unit } from "@levkobe/c7one-dev";
import type { Purse } from "../derived/derived";
import { coinColor } from "../look/look";
import type { CoinKind, Price } from "../rules/rules";
import { useCoins } from "./useCoins";

const centSignPath = "M12.7 7.4A3.4 3.4 0 1 0 12.7 12.6M10.5 5V15";

function coinStampStrokes(color: string, extraWidth: number): string {
  return `<g fill="none" stroke="${color}" stroke-linecap="round">
<circle cx="10" cy="10" r="8" stroke-width="${1.1 + extraWidth}"/>
<path d="${centSignPath}" stroke-width="${1.5 + extraWidth}"/>
</g>`;
}

const coinFaceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
${coinStampStrokes("rgba(255,255,255,0.3)", 1.2)}
${coinStampStrokes("rgba(0,0,0,0.6)", 0)}
</svg>`;

const coinFaceLayer = `url("data:image/svg+xml,${encodeURIComponent(coinFaceSvg)}") center / 100% 100% no-repeat`;

export function coinBackgroundOf(coin: CoinKind): string {
  const color = coinColor(coin);
  const body = `radial-gradient(circle at 30% 30%, color-mix(in oklab, ${color} 45%, white), ${color} 55%, color-mix(in oklab, ${color} 70%, black))`;
  return `${coinFaceLayer}, ${body}`;
}

export function ColorDot({ background, children }: { background: string; children?: ReactNode }) {
  return (
    <Unit
      as="span"
      aria-hidden="true"
      width="16px"
      height="16px"
      style={{ background }}
      className="inline-grid shrink-0 place-items-center rounded-full text-[10px] font-bold text-fg ring-1 ring-black/20"
    >
      {children}
    </Unit>
  );
}

export function CoinDot({ coin }: { coin: CoinKind }) {
  return <ColorDot background={coinBackgroundOf(coin)} />;
}

export function CoinBadge({ price, title }: { price: Price; title?: string }) {
  const coins = useCoins();
  if (price.count === 0) return coins.price(price);
  return (
    <Box
      as="span"
      flow="row"
      title={title ?? coins.price(price)}
      className="inline-flex c7-align gap-1 tabular-nums"
    >
      {price.count}
      <CoinDot coin={price.coin} />
    </Box>
  );
}

export function PurseBadges({ purse }: { purse: Purse }) {
  const coins = useCoins();
  if (purse.isEmpty()) return coins.purse(purse);
  return (
    <Box
      as="span"
      flow="row"
      aria-label={coins.purse(purse)}
      className="inline-flex flex-wrap c7-align gap-2"
    >
      {purse.prices().map((price) => (
        <CoinBadge key={price.coin} price={price} />
      ))}
    </Box>
  );
}
