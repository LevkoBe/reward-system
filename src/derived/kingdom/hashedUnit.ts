const seed = 7919;

function mixedHash(hash: number, value: number): number {
  const mixed = Math.imul(hash ^ value, 0x9e3779b1);
  return Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b);
}

export function hashedUnit(values: readonly number[]): number {
  const hash = values.reduce(mixedHash, seed);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}
