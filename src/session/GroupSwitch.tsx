import { Plus } from "lucide-react";
import { Button, Icon, Select } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useStartNewGroup } from "./sessionContext";
import { useGroups } from "./useGroups";

export function GroupSwitch() {
  const { t } = useI18n();
  const { groups, currentGroup, openGroup } = useGroups();
  const startNewGroup = useStartNewGroup();
  const groupItems = [...groups]
    .sort((first, second) => first.name.localeCompare(second.name))
    .map((group) => ({ value: group.id, label: group.name }));
  return (
    <>
      <Select
        aria-label={t("header.group")}
        items={groupItems}
        value={currentGroup?.id}
        onSelect={openGroup}
        width="32-"
      />
      <Button variant="ghost" size="sm" title={t("header.newGroup")} aria-label={t("header.newGroup")} onClick={startNewGroup}>
        <Icon icon={Plus} />
      </Button>
    </>
  );
}
