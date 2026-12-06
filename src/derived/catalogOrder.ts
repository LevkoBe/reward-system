interface OrderedRow {
  order: number;
}

export function byOrder<Row extends OrderedRow>(rows: readonly Row[]): Row[] {
  return [...rows].sort((first, second) => first.order - second.order);
}

export function nextOrder(rows: readonly OrderedRow[]): number {
  return rows.reduce((highest, row) => Math.max(highest, row.order + 1), 0);
}
