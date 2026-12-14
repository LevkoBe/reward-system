export interface Tagged {
  tags?: readonly string[];
}

export function tagsOf(items: readonly Tagged[]): string[] {
  return [...new Set(items.flatMap((item) => item.tags ?? []))].sort((first, second) => first.localeCompare(second));
}

export function primaryTagOf(item: Tagged): string | undefined {
  return item.tags?.[0];
}

export function tagFilter(shownTags: readonly string[]): (item: Tagged) => boolean {
  if (shownTags.length === 0) return () => true;
  return (item) => (item.tags ?? []).some((tag) => shownTags.includes(tag));
}
