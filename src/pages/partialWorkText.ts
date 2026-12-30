export function partialWorkTextOf(deedName: string, share: number): string {
  return `${deedName} · ${Math.round(share * 100)}%`;
}
