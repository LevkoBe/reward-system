import type { KingdomGame, Trophy } from "../../data/data";
import type { KingdomMap } from "./KingdomMap";

const noOwnerMark = ".";
const ownerIndexRadix = 36;

export function currentGameOf(games: readonly KingdomGame[]): KingdomGame | undefined {
  return games.reduce<KingdomGame | undefined>((latest, game) => (latest && latest.game >= game.game ? latest : game), undefined);
}

export function trophyBoardOf(map: KingdomMap): Pick<Trophy, "ownerIds" | "ownerBySquare"> {
  const ownerIdOfSquare = map.board.squares.map((square) => map.territoryOwnerOf(square));
  const ownerIds = [...new Set(ownerIdOfSquare.filter((ownerId) => ownerId !== undefined))].sort();
  const ownerBySquare = ownerIdOfSquare
    .map((ownerId) => (ownerId === undefined ? noOwnerMark : ownerIds.indexOf(ownerId).toString(ownerIndexRadix)))
    .join("");
  return { ownerIds, ownerBySquare };
}

export function trophyOwnerIdAt({ ownerIds, ownerBySquare }: Pick<Trophy, "ownerIds" | "ownerBySquare">, square: number): string | undefined {
  const mark = ownerBySquare[square];
  return mark === undefined || mark === noOwnerMark ? undefined : ownerIds[parseInt(mark, ownerIndexRadix)];
}
