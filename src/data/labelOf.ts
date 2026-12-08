import type { LabelOf, LabelTarget } from "@levkobe/c7one-dev/data";
import type { Locale } from "@levkobe/c7one-dev";
import { dictionaryOf } from "../i18n/i18n";

function labelKeyOf({ tableName, fieldName, choice }: LabelTarget): string {
  return choice === undefined
    ? `field.${tableName}.${fieldName}`
    : `choice.${fieldName}.${choice}`;
}

export function labelOfLocale(locale: Locale): LabelOf {
  const dictionary = dictionaryOf(locale);
  return (target) => dictionary[labelKeyOf(target)];
}
