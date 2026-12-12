export function valueOrInserted<Key, Value>(map: Map<Key, Value>, key: Key, createValue: () => Value): Value {
  if (!map.has(key)) map.set(key, createValue());
  return map.get(key)!;
}
