function shareOfRange(signedValue: number): string {
  return `clamp(0, ${signedValue} / var(--value-range), 1)`;
}

export function shadedBackground(color: string, value: number): string {
  const tinted = `color-mix(in oklab, ${color} calc(var(--category-tint) * 1%), var(--color-bg-elevated))`;
  const lightened = `color-mix(in oklab, ${tinted}, white calc(${shareOfRange(value)} * var(--value-shade) * 1%))`;
  return `color-mix(in oklab, ${lightened}, black calc(${shareOfRange(-value)} * var(--value-shade) * 1%))`;
}
