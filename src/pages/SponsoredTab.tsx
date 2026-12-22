import { useMemo, type ReactNode } from "react";
import { Undo2 } from "lucide-react";
import { Box, Button, Collection, Heading, Icon } from "@levkobe/c7one-dev";
import { changeDeedTerms, usePublications, useWorksheet } from "../commands/commands";
import { useRows, useTable, type Deed } from "../data/data";
import { deedPriceOf, isSponsored, sponsorIdOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryTonedItem } from "../look/look";
import { DeedPriceBadge } from "./DeedPriceBadge";
import { useMemberNameById } from "./useMemberNameById";

function SponsoredSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box flow="column" width="fill" className="gap-2">
      <Heading level={5}>{title}</Heading>
      {children}
    </Box>
  );
}

function MySponsoredDeeds({ memberId, onOpen }: { memberId: string; onOpen: (deed: Deed) => void }) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  const sponsored = useWorksheet(memberId).filter(isSponsored);
  return (
    <Collection
      framed
      items={sponsored}
      keyExtractor={(deed) => deed.id}
      emptyMessage={t("sponsored.empty")}
      renderItem={(deed) => (
        <CategoryTonedItem
          categoryId={deed.categoryId}
          data-sponsored-deed="mine"
          onClick={() => onOpen(deed)}
          description={<DeedPriceBadge price={deedPriceOf(deed)} />}
          trailing={
            <Button
              size="sm"
              variant="ghost"
              onClick={(event) => {
                event.stopPropagation();
                changeDeedTerms(deeds, deed, { requestedPayer: "nobody" });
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
  );
}

function useDeedsSponsoredByOthers(memberId: string): Deed[] {
  const deeds = useRows("deeds");
  const publications = usePublications();
  return useMemo(() => publications.sponsoredByOthersOf(deeds, memberId), [publications, deeds, memberId]);
}

function OthersSponsoredDeeds({ memberId, onOpen }: { memberId: string; onOpen: (deed: Deed) => void }) {
  const { t } = useI18n();
  const nameById = useMemberNameById();
  const sponsoredByOthers = useDeedsSponsoredByOthers(memberId);
  return (
    <Collection
      framed
      items={sponsoredByOthers}
      keyExtractor={(deed) => deed.id}
      emptyMessage={t("sponsored.othersEmpty")}
      renderItem={(deed) => (
        <CategoryTonedItem
          categoryId={deed.categoryId}
          data-sponsored-deed="others"
          onClick={() => onOpen(deed)}
          description={<DeedPriceBadge price={deedPriceOf(deed)} />}
          trailing={t("payment.sponsor", { name: nameById.get(sponsorIdOf(deed) ?? "") ?? "" })}
        >
          {deed.name}
        </CategoryTonedItem>
      )}
    />
  );
}

interface SponsoredTabProps {
  memberId: string;
  onOpen: (deed: Deed) => void;
  onOpenStoreDeed: (deed: Deed) => void;
}

export function SponsoredTab({ memberId, onOpen, onOpenStoreDeed }: SponsoredTabProps) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" className="gap-6 p-6">
      <SponsoredSection title={t("sponsored.mine")}>
        <MySponsoredDeeds memberId={memberId} onOpen={onOpen} />
      </SponsoredSection>
      <SponsoredSection title={t("sponsored.others")}>
        <OthersSponsoredDeeds memberId={memberId} onOpen={onOpenStoreDeed} />
      </SponsoredSection>
    </Box>
  );
}
