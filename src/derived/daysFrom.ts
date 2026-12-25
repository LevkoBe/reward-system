import { addDays, startOfDay } from "@levkobe/c7one-dev";

export function daysFrom(first: Date, last: Date): Date[] {
  const days: Date[] = [];
  for (let day = startOfDay(first); day <= last; day = addDays(day, 1))
    days.push(day);
  return days;
}
