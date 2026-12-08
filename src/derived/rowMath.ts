export function latestByAt<Row extends { at: string }>(
  rows: readonly Row[],
): Row | undefined {
  return rows.reduce<Row | undefined>(
    (latest, row) => (latest && latest.at >= row.at ? latest : row),
    undefined,
  );
}

export function groupedBy<Row>(
  rows: readonly Row[],
  keyOf: (row: Row) => string | undefined,
): Map<string, Row[]> {
  const rowsByKey = new Map<string, Row[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key !== undefined)
      rowsByKey.set(key, [...(rowsByKey.get(key) ?? []), row]);
  }
  return rowsByKey;
}

export function sum(numbers: readonly number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}
