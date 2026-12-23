import type { Line } from "./cart";
import { BOX_SIZE } from "./products";

/** Four loose bags become a box in Shopify. Existing one-time boxes also qualify. */
export const isLooseBag = (line: Line) => line.kind === "bag" && (line.size ?? 1) === 1 && !line.every;

export function bagsUntilGift(lines: readonly Line[]) {
  if (lines.some((line) => line.kind === "box" && line.ids.length >= BOX_SIZE && !line.every)) return 0;
  const loose = lines.reduce((count, line) => count + (isLooseBag(line) ? line.qty : 0), 0);
  return Math.max(0, BOX_SIZE - loose);
}
