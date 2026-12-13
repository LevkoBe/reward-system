import { Undo2 } from "lucide-react";
import { Box, Button, Collection, Icon } from "@levkobe/c7one-dev";
import { usePublicationCommands, usePublications, useWorksheet } from "../commands/commands";
import type { Deed } from "../data/data";
import { deedPriceOf, isOffered } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryTonedItem } from "../look/look";
import { DeedPriceBadge } from "./DeedPriceBadge";

interface SponsoredTabProps {
  memberId: string;
  onOpen: (deed: Deed) => void;
}

export function SponsoredTab({ memberId, onOpen }: SponsoredTabProps) {
  const { t } = useI18n();
  const publications = usePublications();
  const { unpublish } = usePublicationCommands("deeds");
  const offered = useWorksheet(memberId).filter(isOffered);
  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Collection
        framed
        items={offered}
        keyExtractor={(deed) => deed.id}
        emptyMessage={t("sponsored.empty")}
        renderItem={(deed) => (
          <CategoryTonedItem
            categoryId={deed.categoryId}
            data-sponsored-deed=""
            onClick={() => onOpen(deed)}
            description={<DeedPriceBadge price={deedPriceOf(deed)} status={publications.deedStatusOf(deed)} />}
            trailing={
              <Button
                size="sm"
                variant="ghost"
                onClick={(event) => {
                  event.stopPropagation();
                  unpublish(deed);
                }}
              >
                <Icon icon={Undo2} />
                {deed.stage === "sponsored" ? t("sponsored.remove") : t("item.withdraw")}
              </Button>
            }
          >
            {deed.name}
          </CategoryTonedItem>
        )}
      />
    </Box>
  );
}
