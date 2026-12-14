import { useTable } from "../data/data";
import type { SeedLocale } from "../i18n/i18n";
import { loadSeed, seedSettingsOf } from "../seed/seed";
import type { GroupPlace } from "./groupSource";
import { useGroups } from "./useGroups";

export interface GroupSetup {
  groupName: string;
  seedLanguage: SeedLocale;
  adminName: string;
  adminPin?: string;
  playerNames: string;
  packIds: readonly string[];
}

function namesFromLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function useGroupCreation() {
  const { addGroup } = useGroups();
  const settings = useTable("settings");
  const members = useTable("members");
  const profiles = useTable("profiles");
  const categories = useTable("categories");
  const achievements = useTable("achievements");
  const deeds = useTable("deeds");
  const rewards = useTable("rewards");

  const addMember = (
    name: string,
    role: "admin" | "player",
    email?: string,
  ) => {
    const member = members.insert({ name, role, email });
    profiles.insert({ memberId: member.id });
    return member;
  };

  return (setup: GroupSetup, place: GroupPlace, adminEmail?: string) => {
    settings.insert({
      ...seedSettingsOf(setup.seedLanguage),
      groupName: setup.groupName,
      adminPin: setup.adminPin || undefined,
    });
    const admin = addMember(setup.adminName, "admin", adminEmail);
    for (const playerName of namesFromLines(setup.playerNames ?? ""))
      addMember(playerName, "player");
    loadSeed(setup.seedLanguage, { categories, achievements, deeds, rewards }, setup.packIds);
    addGroup({ ...place, name: setup.groupName, currentMemberId: admin.id });
  };
}
