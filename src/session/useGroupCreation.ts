import { useTable } from "../data/data";
import type { SeedLocale } from "../i18n/i18n";
import { loadSeed, seedSettingsOf } from "../seed/seed";
import { useGroups } from "./useGroups";

export interface GroupSetup {
  groupName: string;
  seedLanguage: SeedLocale;
  adminName: string;
  adminPin: string;
  playerNames: string;
}

function namesFromLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function useGroupCreation(storageKey: string) {
  const { addLocalGroup } = useGroups();
  const settings = useTable("settings");
  const members = useTable("members");
  const profiles = useTable("profiles");
  const categories = useTable("categories");
  const achievements = useTable("achievements");
  const deeds = useTable("deeds");
  const rewards = useTable("rewards");

  const addMember = (name: string, role: "admin" | "player") => {
    const member = members.insert({ name, role });
    profiles.insert({ memberId: member.id });
    return member;
  };

  return (setup: GroupSetup) => {
    settings.insert({
      ...seedSettingsOf(setup.seedLanguage),
      groupName: setup.groupName,
      adminPin: setup.adminPin || undefined,
    });
    const admin = addMember(setup.adminName, "admin");
    for (const playerName of namesFromLines(setup.playerNames)) addMember(playerName, "player");
    loadSeed(setup.seedLanguage, { categories, achievements, deeds, rewards });
    addLocalGroup({ name: setup.groupName, storageKey, currentMemberId: admin.id });
  };
}
