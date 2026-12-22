import { createData } from "@levkobe/c7one-dev/data";
import { scheduleFormItem } from "./scheduleField";
import { schema } from "./schema";

export const {
  DataProvider,
  useRows,
  useRow,
  useTable,
  useReadEveryTable,
  useDataStatus,
  NewRecordForm,
  RecordEditForm,
  RecordTable,
} = createData(schema, { formItemByFieldKind: { cron: scheduleFormItem } });
