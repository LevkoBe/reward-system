import { useMemo } from "react";
import { Box, Unit } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import { useRows, type Trophy } from "../data/data";
import { boardOf, trophyOwnerIdAt } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { kingdomSquareBackground } from "../look/look";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

function TrophyBoard({ trophy }: { trophy: Trophy }) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  const items = useMemo(() => {
    const board = boardOf(trophy.side, trophy.game);
    return board.squares.map((square) => {
      const owner = ownerById.get(trophyOwnerIdAt(trophy, square) ?? "");
      const background = kingdomSquareBackground({ season: trophy.season, terrain: board.terrainOf(square), territoryColor: owner?.color });
      return { background, label: owner?.name ?? "" };
    });
  }, [trophy, ownerById]);
  const caption = t("profile.trophyCaption", { season: t(`choice.season.${trophy.season}`), game: trophy.game });
  return (
    <Box flow="column" width="12rem" className="c7-round gap-2 border-4 border-double border-accent p-2">
      <CellGrid columns={trophy.side} items={items} aria-label={caption} width="11rem" height="11rem" />
      <Unit as="span" className="text-center text-sm text-fg-muted">{caption}</Unit>
    </Box>
  );
}

export function useTrophiesOf(memberId: string): Trophy[] {
  return useRows("trophies").filter((trophy) => trophy.winnerId === memberId);
}

export function TrophyShelf({ trophies }: { trophies: readonly Trophy[] }) {
  return (
    <Box flow="row" width="fill" className="flex-wrap gap-4">
      {trophies.map((trophy) => (
        <TrophyBoard key={trophy.id} trophy={trophy} />
      ))}
    </Box>
  );
}
