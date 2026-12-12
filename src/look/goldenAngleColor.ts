const goldenAngleDegrees = 137.508;
const firstHueDegrees = 20;

export function goldenAngleColor(position: number): string {
  const hue = (firstHueDegrees + position * goldenAngleDegrees) % 360;
  return `oklch(0.7 0.15 ${hue.toFixed(1)})`;
}
