import { textHash } from "../derived/derived";
import { goldenAngleColor } from "./goldenAngleColor";

export function tagColor(tag: string): string {
  return goldenAngleColor(textHash(tag) >>> 0);
}
