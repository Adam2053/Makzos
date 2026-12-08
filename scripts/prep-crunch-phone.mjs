import sharp from "sharp";
import path from "node:path";

/**
 * The hopscotch, recut for phones (public/brand/crunch/crunch-hopscotch-phone.webp). The wide
 * art is mostly empty trail, so at phone width the kid comes out tiny. Here the kid keeps their
 * full size and the trail after them is squeezed sideways to fit the card; the makhana at its end
 * is pasted back unsqueezed, so it stays round. Run after prep-crunch.mjs:
 *
 *   node scripts/prep-crunch-phone.mjs
 */
const DIR = path.resolve("public/brand/crunch");
const SRC = path.join(DIR, "crunch-hopscotch.webp");
const OUT = path.join(DIR, "crunch-hopscotch-phone.webp");

/** All in the 2400×891 source. The kid, with the first square under their foot. */
const CUT = 760;
/** How much of its width the trail keeps. */
const SQUEEZE = 0.4;
/** Where the trail starts, and the makhana sitting at its far end. */
const TRAIL_TOP = 600;
const SEED = { left: 2222, top: 632, width: 104, height: 94 };

const src = sharp(SRC);
const { width: W, height: H } = await src.metadata();
const trailW = Math.round((W - CUT) * SQUEEZE);

const kid = await sharp(SRC).extract({ left: 0, top: 0, width: CUT, height: H }).png().toBuffer();
const trail = await sharp(SRC)
  .extract({ left: CUT, top: TRAIL_TOP, width: W - CUT, height: H - TRAIL_TOP })
  .resize({ width: trailW, height: H - TRAIL_TOP, fit: "fill" })
  .png()
  .toBuffer();
const seed = await sharp(SRC).extract(SEED).png().toBuffer();
const seedX = Math.round(CUT + (SEED.left + SEED.width / 2 - CUT) * SQUEEZE - SEED.width / 2);

const out = CUT + trailW + Math.max(0, seedX + SEED.width - (CUT + trailW));
const done = await sharp({ create: { width: out, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([
    { input: kid, left: 0, top: 0 },
    { input: trail, left: CUT, top: TRAIL_TOP },
    { input: seed, left: seedX, top: SEED.top },
  ])
  .webp({ quality: 86, alphaQuality: 90, effort: 6 })
  .toFile(OUT);
console.log(`✓ crunch-hopscotch-phone.webp  ${done.width}×${done.height}`);
