import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";

/**
 * The product card's hover shots: every flavour's pack, open and empty, leaning 18.25°
 * (makzosassets/all hover packet/) → /public/brand/scenes/open/<flavour>.webp. The makhana float
 * out of the mouth as separate pieces on the card (lib/ingredients floaters), so none are baked in.
 *
 * All six renders share one camera: the same 2596×3000 canvas, the pack in the same place. So
 * each is cut to the same box, and one set of numbers (openShot in lib/products) places them all.
 *
 *   node scripts/prep-hover-packs.mjs
 */
const SRC = path.resolve("makzosassets/all hover packet");
const OUT = path.resolve("public/brand/scenes/open");

/** Render file → flavour id. The Chettinadu render kept its working name. */
const FILES = {
  "rasam.png": "rasam",
  "sweet.png": "sweet-tamarind",
  "macncheese.png": "mac-cheese",
  "curryleaves.png": "curry-leaves",
  "sweetthaichilli.png": "thai-chilli",
  "without_makhana_no_reflection_mockup.png": "chettinadu",
};

/** The pack's outline in every render (alpha over half), measured once: they all match. */
const BOX = { left: 287, top: 458, width: 2022, height: 2460 };
const HEIGHT = 760;

await fs.mkdir(OUT, { recursive: true });
for (const [file, id] of Object.entries(FILES)) {
  const out = path.join(OUT, `${id}.webp`);
  const info = await sharp(path.join(SRC, file))
    .extract(BOX)
    .resize({ height: HEIGHT })
    .webp({ quality: 84, alphaQuality: 90, effort: 6 })
    .toFile(out);
  const { size } = await fs.stat(out);
  console.log(`✓ open/${id}.webp  ${info.width}×${info.height}  ${(size / 1024).toFixed(0)} KB`);
}
