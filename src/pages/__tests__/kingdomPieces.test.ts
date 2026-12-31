import { describe, expect, it } from "vitest";
import type { Soldier } from "../../derived/derived";
import type { CoinKind } from "../../rules/rules";
import { pieceOf } from "../useKingdomView";
import type { KingdomOwner } from "../useKingdomOwnerById";

function ownerWith(symbolByCoin: Record<CoinKind, string>): KingdomOwner {
  return { name: "Ann", color: "#f80", symbolByCoin };
}

function soldierOf(coin: CoinKind): Soldier {
  return { id: `soldier-${coin}`, memberId: "ann", coin } as Soldier;
}

const shapes = { copper: "●", bronze: "▲", silver: "■", gold: "◆", unique: "★" };
const sameLetter = { copper: "a", bronze: "a", silver: "a", gold: "a", unique: "a" };

describe("kingdom pieces", () => {
  it("shows each coin's own symbol plainly when the symbols differ", () => {
    expect(pieceOf(soldierOf("silver"), 3, ownerWith(shapes), false)).toEqual({ id: "soldier-silver", cell: 3, color: "var(--color-coin-silver)", background: "#f80", mark: "■", isFramed: false });
    expect(pieceOf(soldierOf("gold"), 4, ownerWith(shapes), false)).toEqual({ id: "soldier-gold", cell: 4, color: "var(--color-coin-gold)", background: "#f80", mark: "◆", isFramed: false });
  });

  it("frames a soldier that stands still and leaves a moving one unframed", () => {
    expect(pieceOf(soldierOf("copper"), 0, ownerWith(shapes), true)).toMatchObject({ isFramed: true });
    expect(pieceOf(soldierOf("copper"), 0, ownerWith(shapes), false)).toMatchObject({ isFramed: false });
  });

  it("tells coins apart by case, weight and underline when every coin has the same symbol", () => {
    expect(pieceOf(soldierOf("bronze"), 0, ownerWith(sameLetter), false)).toMatchObject({ mark: "a", isBold: false, isUnderlined: true });
    expect(pieceOf(soldierOf("unique"), 0, ownerWith(sameLetter), false)).toMatchObject({ mark: "A", isBold: true, isUnderlined: false });
  });
});
