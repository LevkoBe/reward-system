import { Undo2 } from "lucide-react";
import { Box, Button, Collection, Icon } from "@levkobe/c7one-dev";
import { changeRequestedPayer, useWorksheet } from "../commands/commands";
import { useTable, type Deed } from "../data/data";
import { deedPriceOf, isSponsored } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryTonedItem } from "../look/look";
import { DeedPriceBadge } from "./DeedPriceBadge";

interface SponsoredTabProps {
  memberId: string;
  onOpen: (deed: Deed) => void;
}

export function SponsoredTab({ memberId, onOpen }: SponsoredTabProps) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  const sponsored = useWorksheet(memberId).filter(isSponsored);
  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Collection
        framed
        items={sponsored}
        keyExtractor={(deed) => deed.id}
        emptyMessage={t("sponsored.empty")}
        renderItem={(deed) => (
          <CategoryTonedItem
            categoryId={deed.categoryId}
            data-sponsored-deed=""
            onClick={() => onOpen(deed)}
            description={<DeedPriceBadge price={deedPriceOf(deed)} />}
            trailing={
              <Button
                size="sm"
                variant="ghost"
                onClick={(event) => {
                  event.stopPropagation();
                  changeRequestedPayer(deeds, deed, "nobody");
                }}
              >
                <Icon icon={Undo2} />
                {t("sponsored.remove")}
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
