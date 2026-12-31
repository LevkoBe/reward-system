import {
  createData,
  defineSchema,
  field,
  LocalSource,
  table,
  type RowOfTable,
} from "@levkobe/c7one-dev/data";
import type { Side } from "../rules/rules";

export const groupKinds = ["local", "shared"] as const;
export type GroupKind = (typeof groupKinds)[number];

export type FiltersBySide = Partial<Record<Side, object>>;

const deviceSchema = defineSchema({
  groups: table(
    {
      name: field.text(),
      kind: field.choice(groupKinds),
      storageKey: field.text(),
      sheetId: field.text().optional(),
      openedAt: field.datetime(),
      currentMemberId: field.text().optional(),
      kingdomSeenAt: field.datetime().optional(),
      rewardsSeenAtByMemberId: field.json<Record<string, string>>().optional(),
      seenNoticeIdsByMemberId: field.json<Record<string, string[]>>().optional(),
      filtersByMemberId: field.json<Record<string, FiltersBySide>>().optional(),
    },
    { labelField: "name" },
  ),
});

export type DeviceGroup = RowOfTable<typeof deviceSchema, "groups">;

export type DeleteScope = "local" | "device" | "everyone";

const deleteScopeByKind: Record<GroupKind, (isAdminDevice: boolean) => DeleteScope> = {
  local: () => "local",
  shared: (isAdminDevice) => (isAdminDevice ? "everyone" : "device"),
};

export function deleteScopeOf(kind: GroupKind, isAdminDevice: boolean): DeleteScope {
  return deleteScopeByKind[kind](isAdminDevice);
}

export const {
  DataProvider: DeviceDataProvider,
  useRows: useDeviceRows,
  useTable: useDeviceTable,
  useDataStatus: useDeviceStatus,
} = createData(deviceSchema);

export const deviceSource = new LocalSource("reward-system:device");

export function newGroupStorageKey(): string {
  return `reward-system:${crypto.randomUUID()}`;
}
