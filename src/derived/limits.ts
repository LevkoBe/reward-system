export function isWithinLimit(
  item: { limit?: number },
  usedCount: number,
): boolean {
  return item.limit === undefined || usedCount < item.limit;
}
