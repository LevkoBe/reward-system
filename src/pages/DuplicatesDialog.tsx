import { useMemo, useState } from "react";
import { CopyX, Trash2 } from "lucide-react";
import { Body, Box, Button, Heading, Icon, Modal } from "@levkobe/c7one-dev";
import { useDuplicateRemoval } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { deedPriceOf, duplicateGroupsOf, pathByCategoryId, suggestedRemovalIdsOf, type CommonDeed, type DuplicateGroup } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CoinBadge } from "./CoinBadge";
import { CreateButton } from "./CreateButton";
import { ItemTextLists } from "./ItemTextLists";
import { LabelledCheckbox } from "./LabelledCheckbox";
import { useMemberNameById } from "./useMemberNameById";

function useCategoryPathText() {
  const { t } = useI18n();
  const categories = useRows("categories");
  const pathById = useMemo(() => pathByCategoryId(categories), [categories]);
  return ({ categoryId }: Deed) => pathById.get(categoryId ?? "")?.join(" / ") ?? t("category.uncategorized");
}

interface DuplicateDeedRowProps {
  commonDeed: CommonDeed;
  categoryPathText: string;
  approvedOwnerName?: string;
  isKept: boolean;
  onKeptChange: (isKept: boolean) => void;
}

function DuplicateDeedRow({ commonDeed: { deed, approvedOwnerId }, categoryPathText, approvedOwnerName, isKept, onKeptChange }: DuplicateDeedRowProps) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" data-duplicate-deed={deed.id} className="gap-1">
      <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2">
        <LabelledCheckbox label={t("duplicates.keep", { category: categoryPathText })} checked={isKept} onCheckedChange={onKeptChange} />
        <CoinBadge price={deedPriceOf(deed)} />
      </Box>
      {approvedOwnerId !== undefined && (
        <Body size="sm" muted>
          {t("duplicates.alsoInList", { name: approvedOwnerName ?? "" })}
        </Body>
      )}
      <ItemTextLists item={deed} />
    </Box>
  );
}

function DuplicatesDialog({ groups, onClose }: { groups: readonly DuplicateGroup[]; onClose: () => void }) {
  const { t, tn } = useI18n();
  const removeDuplicates = useDuplicateRemoval();
  const nameById = useMemberNameById();
  const categoryPathTextOf = useCategoryPathText();
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(() => new Set(suggestedRemovalIdsOf(groups)));
  const setKept = (deedId: string, isKept: boolean) => {
    const nextIds = new Set(removedIds);
    if (isKept) nextIds.delete(deedId);
    else nextIds.add(deedId);
    setRemovedIds(nextIds);
  };
  const deleteButton = (
    <Button
      tone="error"
      disabled={removedIds.size === 0}
      onClick={() => {
        removeDuplicates(removedIds);
        onClose();
      }}
    >
      <Icon icon={Trash2} />
      {t("duplicates.delete", { deeds: tn("store.deeds", removedIds.size) })}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={t("duplicates.title")} description={t("duplicates.description")} maxHeight="90vh" footer={deleteButton}>
      <Box flow="column" width="fill" className="gap-5">
        {groups.map(({ name, commonDeeds }) => (
          <Box key={commonDeeds[0].deed.id} flow="column" width="fill" className="gap-2">
            <Heading level={5}>{name}</Heading>
            {commonDeeds.map((commonDeed) => (
              <DuplicateDeedRow
                key={commonDeed.deed.id}
                commonDeed={commonDeed}
                categoryPathText={categoryPathTextOf(commonDeed.deed)}
                approvedOwnerName={nameById.get(commonDeed.approvedOwnerId ?? "")}
                isKept={!removedIds.has(commonDeed.deed.id)}
                onKeptChange={(isKept) => setKept(commonDeed.deed.id, isKept)}
              />
            ))}
          </Box>
        ))}
      </Box>
    </Modal>
  );
}

export function DuplicatesButton() {
  const { t } = useI18n();
  const deeds = useRows("deeds");
  const publications = useRows("publications");
  const groups = useMemo(() => duplicateGroupsOf(deeds, publications), [deeds, publications]);
  const [isOpen, setIsOpen] = useState(false);
  if (groups.length === 0) return null;
  return (
    <>
      <CreateButton icon={CopyX} label={t("duplicates.open", { count: groups.length })} onClick={() => setIsOpen(true)} />
      {isOpen && <DuplicatesDialog groups={groups} onClose={() => setIsOpen(false)} />}
    </>
  );
}
