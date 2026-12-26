export function latestByAt<Row extends { at: string }>(
  rows: readonly Row[],
): Row | undefined {
  return rows.reduce<Row | undefined>(
    (latest, row) => (latest && latest.at >= row.at ? latest : row),
    undefined,
  );
}

export function groupedBy<Row, Key = string>(
  rows: readonly Row[],
  keyOf: (row: Row) => Key | undefined,
): Map<Key, Row[]> {
  const rowsByKey = new Map<Key, Row[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key === undefined) continue;
    const group = rowsByKey.get(key);
    if (group) group.push(row);
    else rowsByKey.set(key, [row]);
  }
  return rowsByKey;
}

export function sum(numbers: readonly number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}

export function rowById<Row extends { id: string }>(rows: readonly Row[]): Map<string, Row> {
  return new Map(rows.map((row) => [row.id, row]));
}

export function byAt<Row extends { at: string }>(first: Row, second: Row): number {
  return first.at.localeCompare(second.at);
}

export function rowsAfter<Row extends { at: string }>(rows: readonly Row[], after: string | undefined): Row[] {
  return after === undefined ? [...rows] : rows.filter((row) => row.at > after);
}

export function rowsBefore<Row extends { at: string }>(rows: readonly Row[], before: Date): Row[] {
  return rows.filter((row) => new Date(row.at) < before);
}

export function rowsSince<Row extends { at: string }>(rows: readonly Row[], since: Date | undefined): Row[] {
  return since === undefined ? [...rows] : rows.filter((row) => new Date(row.at) >= since);
}

export function memberDeedKey(memberId: string, deedId: string): string {
  return `${memberId}/${deedId}`;
}
