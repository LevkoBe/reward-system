import type { FormFieldValidator, FormItem } from "@levkobe/c7one-dev";
import { formItemByFieldKind, isCronPattern, type RecordFormItem } from "@levkobe/c7one-dev/data";
import type { Deed } from "./data";

export function hasValidSchedule({ repeat, schedule }: Partial<Pick<Deed, "repeat" | "schedule">>): boolean {
  return repeat !== "custom" || (schedule !== undefined && isCronPattern(schedule));
}

const cronFormItem = formItemByFieldKind.cron;

export const scheduleFormItem: RecordFormItem = {
  ...cronFormItem,
  item: (field, value) => {
    const cronItem = cronFormItem.item(field, value) as FormItem & { validate: FormFieldValidator<string> };
    const validate: FormFieldValidator<string> = (pattern, values) =>
      values.repeat === "custom" && pattern === "" ? field.t("form.valueMissing") : cronItem.validate(pattern, values);
    return { ...cronItem, validate } as FormItem;
  },
};
