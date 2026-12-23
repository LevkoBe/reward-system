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

const chessmen = { copper: "♟", bronze: "♞", silver: "♝", gold: "♜", unique: "♛" };
const sameLetter = { copper: "a", bronze: "a", silver: "a", gold: "a", unique: "a" };

describe("kingdom pieces", () => {
  it("shows each coin's own symbol plainly when the symbols differ", () => {
    expect(pieceOf(soldierOf("silver"), 3, ownerWith(chessmen))).toEqual({ id: "soldier-silver", cell: 3, color: "#f80", mark: "♝" });
    expect(pieceOf(soldierOf("gold"), 4, ownerWith(chessmen))).toEqual({ id: "soldier-gold", cell: 4, color: "#f80", mark: "♜" });
  });

  it("tells coins apart by case, weight and underline when every coin has the same symbol", () => {
    expect(pieceOf(soldierOf("bronze"), 0, ownerWith(sameLetter))).toMatchObject({ mark: "a", isBold: false, isUnderlined: true });
    expect(pieceOf(soldierOf("unique"), 0, ownerWith(sameLetter))).toMatchObject({ mark: "A", isBold: true, isUnderlined: false });
  });
});
