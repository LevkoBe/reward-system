import {
  createData,
  defineSchema,
  field,
  LocalSource,
  table,
} from "@levkobe/c7one-dev/data";

export const groupKinds = ["local", "shared"] as const;
export type GroupKind = (typeof groupKinds)[number];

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
    },
    { labelField: "name" },
  ),
});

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
