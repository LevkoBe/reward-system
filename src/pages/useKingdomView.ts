import { useMemo } from "react";
import type { CellGridState, GridCell, GridPiece } from "@levkobe/c7one-dev/drawing";
import type { KingdomMap, Soldier } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { kingdomSquareBackground } from "../look/look";
import { roadSpeedOf, type CoinKind, type TerrainKind } from "../rules/rules";
import { useKingdomOwnerById, type KingdomOwner } from "./useKingdomOwnerById";

type Translate = ReturnType<typeof useI18n>["t"];

interface SquareFact {
  label: string;
  mark?: string;
}

interface SymbolLook {
  isCapital: boolean;
  isBold: boolean;
  isUnderlined: boolean;
}

const homeMark = "⌂";
const draftMark = "•";
const targetMark = "◦";
const heldTargetMark = "◉";

const symbolLookByCoin: Record<CoinKind, SymbolLook> = {
  copper: { isCapital: false, isBold: false, isUnderlined: false },
  bronze: { isCapital: false, isBold: false, isUnderlined: true },
  silver: { isCapital: false, isBold: true, isUnderlined: false },
  gold: { isCapital: true, isBold: false, isUnderlined: false },
  unique: { isCapital: true, isBold: true, isUnderlined: false },
};

function hasOneSymbolForEveryCoin(owner: KingdomOwner): boolean {
  return new Set(Object.values(owner.symbolByCoin)).size === 1;
}

function styledMarkOf(symbol: string, coin: CoinKind) {
  const { isCapital, isBold, isUnderlined } = symbolLookByCoin[coin];
  return { mark: isCapital ? symbol.toLocaleUpperCase() : symbol.toLocaleLowerCase(), isBold, isUnderlined };
}

export function pieceOf(soldier: Soldier, square: number, owner: KingdomOwner, isStandingStill: boolean): GridPiece {
  const symbol = owner.symbolByCoin[soldier.coin];
  const look = hasOneSymbolForEveryCoin(owner) ? styledMarkOf(symbol, soldier.coin) : { mark: symbol };
  return { id: soldier.id, cell: square, color: owner.color, isFramed: isStandingStill, ...look };
}

class KingdomViewBuilder {
  private readonly drafts: ReadonlySet<number>;
  private readonly openTargets: ReadonlySet<number>;
  private readonly heldTargets: ReadonlySet<number>;

  constructor(
    private readonly map: KingdomMap,
    private readonly ownerById: Map<string, KingdomOwner>,
    viewerId: string,
    draftTargets: readonly number[],
    private readonly t: Translate,
  ) {
    this.drafts = new Set(draftTargets);
    this.openTargets = new Set(map.openTargetsOf(viewerId));
    this.heldTargets = new Set(map.heldTargetsOf(viewerId));
  }

  view(): CellGridState {
    const { squares } = this.map.board;
    return { items: squares.map((square) => this.cellOf(square)), pieces: squares.flatMap((square) => this.piecesOn(square)) };
  }

  private ownerOf(memberId: string | undefined): KingdomOwner | undefined {
    return memberId === undefined ? undefined : this.ownerById.get(memberId);
  }

  private piecesOn(square: number): GridPiece[] {
    const soldier = this.map.soldierOn(square);
    const owner = this.ownerOf(soldier?.memberId);
    return soldier && owner ? [pieceOf(soldier, square, owner, this.map.isStandingStill(square))] : [];
  }

  private cellOf(square: number): GridCell {
    const terrain = this.map.board.terrainOf(square);
    const territoryOwner = this.ownerOf(this.map.territoryOwnerOf(square));
    const facts = this.factsOf(square, terrain, territoryOwner);
    const structureColor = this.ownerOf(this.map.structureOn(square)?.memberId)?.color;
    const background = kingdomSquareBackground({
      season: this.map.gameInfo.season,
      terrain,
      territoryColor: territoryOwner?.color,
      roadCoin: this.map.roadCoinOn(square),
      structureColor,
    });
    return {
      background,
      frameColor: structureColor,
      label: facts.map((fact) => fact.label).join("; "),
      mark: facts.find((fact) => fact.mark !== undefined)?.mark,
    };
  }

  private factsOf(square: number, terrainKind: TerrainKind, territoryOwner: KingdomOwner | undefined): SquareFact[] {
    const { t } = this;
    const terrain = t(`choice.terrain.${terrainKind}`);
    const soldier = this.map.soldierOn(square);
    const homeOwner = this.ownerOf(this.map.homeOwnerOf(square));
    const roadCoin = this.map.roadCoinOn(square);
    const structure = this.map.structureOn(square);
    const structureOwner = this.ownerOf(structure?.memberId);
    const facts: (SquareFact | false | undefined)[] = [
      { label: territoryOwner ? t("kingdom.cell.owned", { terrain, owner: territoryOwner.name }) : t("kingdom.cell.free", { terrain }) },
      soldier && { label: t("kingdom.cell.soldier", { coin: t(`choice.coin.${soldier.coin}`) }) },
      soldier && this.map.isStandingStill(square) && { label: t("kingdom.cell.standingStill") },
      homeOwner && { label: t("kingdom.cell.home", { owner: homeOwner.name }), mark: homeMark },
      this.drafts.has(square) && { label: t("kingdom.cell.draft"), mark: draftMark },
      this.openTargets.has(square) && { label: t("kingdom.cell.target"), mark: targetMark },
      this.heldTargets.has(square) && { label: t("kingdom.cell.heldTarget"), mark: heldTargetMark },
      roadCoin && { label: t("kingdom.cell.road", { coin: t(`choice.coin.${roadCoin}`), steps: roadSpeedOf(roadCoin) }) },
      structure &&
        structureOwner && { label: t("kingdom.cell.structure", { coin: t(`choice.coin.${structure.coin}`), owner: structureOwner.name }) },
    ];
    return facts.filter((fact): fact is SquareFact => Boolean(fact));
  }
}

const noDraftTargets: readonly number[] = [];

export function useKingdomView(map: KingdomMap, viewerId: string, draftTargets?: readonly number[]): CellGridState;
export function useKingdomView(map: KingdomMap | undefined, viewerId: string, draftTargets?: readonly number[]): CellGridState | undefined;
export function useKingdomView(map: KingdomMap | undefined, viewerId: string, draftTargets = noDraftTargets) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  return useMemo(
    () => map && new KingdomViewBuilder(map, ownerById, viewerId, draftTargets, t).view(),
    [map, ownerById, viewerId, draftTargets, t],
  );
}
