import { createData, defineSchema, field, LocalSource, table } from "@levkobe/c7one-dev/data";

const groupKinds = ["local"] as const;

const deviceSchema = defineSchema({
  groups: table(
    {
      name: field.text(),
      kind: field.choice(groupKinds),
      storageKey: field.text(),
      openedAt: field.datetime(),
      currentMemberId: field.text().optional(),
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
