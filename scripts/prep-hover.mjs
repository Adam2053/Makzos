import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";

/**
 * The product card's hover, from mockup_hover/ (the "mockup_hover 2.zip" drop) → /public/brand.
 *
 *  - makhana_medium: the Rasam pack, leaning 18.5°, its mouth full of makhana. The card's pack
 *    tips over and fades into it. Trimmed to the art, not resized beyond a cap.
 *  - makhana_1, round_makhana_2, round_makhana_3, makhana_crumbs: single roasted makhana and a
 *    scatter of crumbs, drawn as PNGs wrapped in SVG. Pulled out of the SVG, trimmed and capped:
 *    these float round the open pack.
 */
const SRC = path.resolve("mockup_hover");
const OUT = path.resolve("public/brand");

/** The PNG an SVG wraps, or the file itself. */
async function source(file) {
  const buf = await fs.readFile(path.join(SRC, file));
  if (!file.endsWith(".svg")) return buf;
  const m = buf.toString("utf8").match(/base64,([^"]+)"/);
  if (!m) throw new Error(`${file}: no embedded image`);
  return Buffer.from(m[1], "base64");
}

const jobs = [
  ["makhana_medium_2596x3000.png", "scenes/rasam-tumble.webp", 760],
  ["makhana_1.svg", "ingredients/makhana-seam.webp", 320],
  ["round_makhana_2.svg", "ingredients/makhana-round.webp", 320],
  ["round_makhana_3.svg", "ingredients/makhana-round-2.webp", 320],
  ["makhana_crumbs.svg", "ingredients/makhana-crumbs.webp", 360],
];

/** Cropped to the pixels that show (alpha over 8): the renders carry a faint haze to their canvas edges. */
async function crop(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= 8) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  console.log(`  crop ${x0},${y0} ${x1 - x0 + 1}×${y1 - y0 + 1} of ${info.width}×${info.height}`);
  return sharp(buf).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).toBuffer();
}

for (const [from, to, width] of jobs) {
  const out = path.join(OUT, to);
  await fs.mkdir(path.dirname(out), { recursive: true });
  const trimmed = await crop(await source(from));
  const info = await sharp(trimmed).resize({ width, height: width, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(out);
  const { size } = await fs.stat(out);
  console.log(`✓ ${to}  ${info.width}×${info.height}  ${(size / 1024).toFixed(0)} KB`);
}
