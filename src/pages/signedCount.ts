export function signedCount(count: number): string {
  return count > 0 ? `+${count}` : `−${Math.abs(count)}`;
}
