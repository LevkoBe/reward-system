import { useMemo } from "react";
import type { CellGridState, GridCell, GridPiece } from "@levkobe/c7one-dev/drawing";
import type { KingdomMap, Soldier } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { coinColor, kingdomSquareBackground } from "../look/look";
import { highestTroopFirst, roadSpeedOf, type CoinKind, type TerrainKind, type Troop } from "../rules/rules";
import { useKingdomOwnerById, type KingdomOwner } from "./useKingdomOwnerById";

type Translate = ReturnType<typeof useI18n>["t"];

interface MarkLook {
  mark: string;
  isBold?: boolean;
  isUnderlined?: boolean;
  isFaint?: boolean;
}

interface SquareFact {
  label: string;
  mark?: MarkLook;
}

interface SymbolLook {
  isCapital: boolean;
  isBold: boolean;
  isUnderlined: boolean;
}

const homeMark = "⌂";
const neutralMark = "✕";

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

function styledMarkOf(symbol: string, coin: CoinKind): MarkLook {
  const { isCapital, isBold, isUnderlined } = symbolLookByCoin[coin];
  return { mark: isCapital ? symbol.toLocaleUpperCase() : symbol.toLocaleLowerCase(), isBold, isUnderlined };
}

function warriorLookOf(owner: KingdomOwner, coin: CoinKind): MarkLook {
  const symbol = owner.symbolByCoin[coin];
  return hasOneSymbolForEveryCoin(owner) ? styledMarkOf(symbol, coin) : { mark: symbol };
}

function targetLookOf(owner: KingdomOwner, troop: Troop): MarkLook {
  return troop === "all" ? { mark: neutralMark } : warriorLookOf(owner, troop);
}

export function pieceOf(soldier: Soldier, square: number, owner: KingdomOwner, isStandingStill: boolean): GridPiece {
  return { id: soldier.id, cell: square, color: coinColor(soldier.coin), background: owner.color, isFramed: isStandingStill, ...warriorLookOf(owner, soldier.coin) };
}

export interface MarchDraft {
  troop: Troop | undefined;
  squares: readonly number[];
}

class KingdomViewBuilder {
  private readonly drafts: ReadonlySet<number>;
  private readonly targets: ReadonlySet<number>;

  constructor(
    private readonly map: KingdomMap,
    private readonly ownerById: Map<string, KingdomOwner>,
    private readonly viewerId: string,
    private readonly draft: MarchDraft,
    private readonly t: Translate,
  ) {
    this.drafts = new Set(draft.squares);
    this.targets = new Set(map.targetsOf(viewerId));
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
    if (!soldier || !owner) return [];
    const isHighlighted = soldier.memberId === this.viewerId && soldier.coin === this.draft.troop;
    return [{ ...pieceOf(soldier, square, owner, this.map.isStandingStill(square)), isHighlighted }];
  }

  private cellOf(square: number): GridCell {
    const terrain = this.map.board.terrainOf(square);
    const territoryOwner = this.ownerOf(this.map.territoryOwnerOf(square));
    const facts = this.factsOf(square, terrain, territoryOwner);
    const structure = this.map.structureOn(square);
    const background = kingdomSquareBackground({
      season: this.map.gameInfo.season,
      terrain,
      territoryColor: territoryOwner?.color,
      roadCoin: this.map.roadCoinOn(square),
      structureOwnerColor: this.ownerOf(structure?.memberId)?.color,
    });
    const look = facts.find((fact) => fact.mark !== undefined)?.mark;
    return {
      background,
      frameColor: structure && coinColor(structure.coin),
      label: facts.map((fact) => fact.label).join("; "),
      mark: look?.mark,
      isMarkBold: look?.isBold,
      isMarkUnderlined: look?.isUnderlined,
      isMarkFaint: look?.isFaint,
    };
  }

  private targetFactsOn(square: number): SquareFact[] {
    const isDraft = this.drafts.has(square);
    const viewer = this.ownerOf(this.viewerId);
    if (!viewer || (!isDraft && !this.targets.has(square))) return [];
    if (isDraft && !this.draft.troop) return [{ label: this.t("kingdom.cell.draft"), mark: { mark: neutralMark } }];
    const sentTroops = this.map.targetTroopsOn(this.viewerId, square);
    const troops = highestTroopFirst.filter((troop) => sentTroops.includes(troop) || (isDraft && troop === this.draft.troop));
    return troops.map((troop) => this.targetFactOf(square, troop, { owner: viewer, isSent: sentTroops.includes(troop) }));
  }

  private targetFactOf(square: number, troop: Troop, { owner, isSent }: { owner: KingdomOwner; isSent: boolean }): SquareFact {
    const sentLabelKey = this.map.isHeldBy(this.viewerId, square) ? "kingdom.cell.heldTarget" : "kingdom.cell.target";
    const label = this.t(isSent ? sentLabelKey : "kingdom.cell.unsentTarget", { coin: this.t(troop === "all" ? "kingdom.sharedOrder" : `choice.coin.${troop}`) });
    return { label, mark: { ...targetLookOf(owner, troop), isFaint: !isSent } };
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
      ...this.targetFactsOn(square),
      homeOwner && { label: t("kingdom.cell.home", { owner: homeOwner.name }), mark: { mark: homeMark } },
      roadCoin && { label: t("kingdom.cell.road", { coin: t(`choice.coin.${roadCoin}`), steps: roadSpeedOf(roadCoin) }) },
      structure &&
        structureOwner && { label: t("kingdom.cell.structure", { coin: t(`choice.coin.${structure.coin}`), owner: structureOwner.name }) },
    ];
    return facts.filter((fact): fact is SquareFact => Boolean(fact));
  }
}

const noDraft: MarchDraft = { troop: undefined, squares: [] };

export function useKingdomView(map: KingdomMap, viewerId: string, draft?: MarchDraft): CellGridState;
export function useKingdomView(map: KingdomMap | undefined, viewerId: string, draft?: MarchDraft): CellGridState | undefined;
export function useKingdomView(map: KingdomMap | undefined, viewerId: string, draft = noDraft) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  return useMemo(
    () => map && new KingdomViewBuilder(map, ownerById, viewerId, draft, t).view(),
    [map, ownerById, viewerId, draft, t],
  );
}
