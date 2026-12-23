import sharp from "sharp";
import path from "node:path";
import fs from "node:fs/promises";

// Keep each cutout centered in its existing animation slot.
const SRC = path.resolve("makzosassets/hover_makhana 2/makhana all flavours");
const OUT = path.resolve("public/brand/ingredients/hover-makhana");
const SIZE = 240;

const folders = {
  "chetinad": "chettinadu",
  "curry leaves": "curry-leaves",
  "mac n cheese": "mac-cheese",
  "rasam and swee tamrind": "rasam-sweet-tamarind",
  "sweet thai chilli": "thai-chilli",
};

for (const [folder, id] of Object.entries(folders)) {
  const source = path.join(SRC, folder);
  const output = path.join(OUT, id);
  await fs.mkdir(output, { recursive: true });
  for (const file of await fs.readdir(source)) {
    const match = file.match(/-(\d+)\.png$/i);
    if (!match) continue;
    await sharp(path.join(source, file))
      .trim({ threshold: 8 })
      .resize(SIZE, SIZE, { fit: "contain", background: "#00000000" })
      .webp({ quality: 84, alphaQuality: 90, effort: 6 })
      .toFile(path.join(output, `${match[1]}.webp`));
  }
}
