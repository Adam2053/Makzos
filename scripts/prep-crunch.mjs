import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";

/**
 * Join the crunch illustrations → /public/brand/crunch. The artwork comes as huge flat PNGs on
 * white, so: scale to twice the final size, flood-fill the white from the edges to transparent
 * (white held inside the figures, such as eyes, stays), trim, then scale down, which smooths
 * the cut edge. The source files are unzipped from join_the_crunch_illustrations.zip:
 *
 *   node scripts/prep-crunch.mjs <folder with the PNGs>
 */
const SRC = path.resolve(process.argv[2] ?? "join_the_crunch_illustrations");
const OUT = path.resolve("public/brand/crunch");

/** [source, output, side to size by, final px]. */
const JOBS = [
  ["join_the_crunch_men.png", "crunch-boombox", "height", 1200],
  ["join_the_crunch_women.png", "crunch-dancer", "height", 1000],
  ["join_the_crunch_kid.png", "crunch-hopscotch", "width", 2400],
];

/** Background is near white: every channel at or above this. The cream in the art sits near 200. */
const WHITE = 238;
/** The PNGs carry a faint frame line at the very edge; shave it off first. */
const INSET = 0.004;

await fs.mkdir(OUT, { recursive: true });

for (const [file, name, side, size] of JOBS) {
  const src = sharp(path.join(SRC, file), { limitInputPixels: false });
  const meta = await src.metadata();
  const dx = Math.round(meta.width * INSET);
  const dy = Math.round(meta.height * INSET);

  const { data, info } = await src
    .extract({ left: dx, top: dy, width: meta.width - 2 * dx, height: meta.height - 2 * dy })
    .resize(side === "width" ? { width: size * 2 } : { height: size * 2 })
    .flatten({ background: "#ffffff" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  clearBackground(data, info.width, info.height);

  const cut = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 0 })
    .png()
    .toBuffer();
  const out = path.join(OUT, `${name}.webp`);
  const done = await sharp(cut)
    .resize(side === "width" ? { width: size } : { height: size })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(out);
  const { size: bytes } = await fs.stat(out);
  console.log(`✓ ${name}.webp  ${done.width}×${done.height}  ${(bytes / 1024).toFixed(0)} KB`);
}

/**
 * Label every near-white region. A region is background if it touches the edge or is large: the
 * insides of the hopscotch squares and the gaps between arm and body are enclosed but still
 * background. Small regions (eye whites, highlights) are part of the drawing and stay.
 */
function clearBackground(px, w, h) {
  const minArea = Math.round(w * h * 0.0004);
  const seen = new Uint8Array(w * h);
  const isWhite = (i) => px[i * 4] >= WHITE && px[i * 4 + 1] >= WHITE && px[i * 4 + 2] >= WHITE;
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !isWhite(start)) continue;
    const region = [start];
    let edge = false;
    seen[start] = 1;
    for (let k = 0; k < region.length; k++) {
      const i = region[k];
      const x = i % w;
      if (x === 0 || x === w - 1 || i < w || i >= w * (h - 1)) edge = true;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < w * (h - 1) ? i + w : -1]) {
        if (n >= 0 && !seen[n] && isWhite(n)) { seen[n] = 1; region.push(n); }
      }
    }
    if (edge || region.length >= minArea) for (const i of region) px[i * 4 + 3] = 0;
  }
}
