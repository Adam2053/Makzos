import type { Ingredient } from "@/components/home/Ingredients";

/**
 * What peeks out from behind the pack when a product card opens: the flavour's ingredient
 * on one side (a photo cut-out where we have one, the drawn ingredient where we don't) and a
 * roasted makhana on the other. Kept small and close: a hint, not a scatter.
 * Illustrative only: not an ingredient list.
 *
 * Each piece carries its own spot, because a long chilli and a single seed need different
 * room. x and y are the piece's centre, offset from the pack's centre, and w its width, all
 * in cqw (hundredths of the card's width) so every card size lands them the same; r is its
 * angle. Photos come from scripts/prep-ingredients.mjs.
 */
type Photo = { kind: "photo"; src: string; width: number; height: number };
type Art = { kind: "art"; art: Ingredient };
/**
 * A piece that comes up out of the open pack's mouth instead of drifting in from the side: x0/y0
 * is where it starts, tucked inside the pack under the front lip (cqw, like x and y). Once out,
 * it keeps floating: d and delay are the float's period and phase (s), fx/fy how far it drifts
 * (cqw), spin how far it turns (deg). An inner piece stays half inside the pack, cut off by the
 * front lip, and holds still.
 */
export type Burst = { x0: number; y0: number; d: number; delay: number; fx: number; fy: number; spin: number; inner?: boolean };
export type Piece = (Photo | Art) & { x: number; y: number; w: number; r: number; burst?: Burst };

const photo = (name: string, width: number, height: number): Photo =>
  ({ kind: "photo", src: `/brand/ingredients/${name}.webp`, width, height });
const art = (a: Ingredient): Art => ({ kind: "art", art: a });

const tomatoWedge = photo("tomato-wedge", 560, 373);
const leafSprig = photo("leaf-sprig", 560, 500);
const chilliFresh2 = photo("chilli-fresh-2", 560, 254);
const chilliDriedLong = photo("chilli-dried-long", 560, 168);
const makhana = photo("makhana-2", 360, 319);

/*
 * Two spots, both in front of the pack and overlapping its edge a little: the ingredient on
 * its lower left side, the makhana on its top right corner.
 * The pack, open, is about 61cqw wide and 90cqw tall (sides near ±30, corners near ±45).
 */
const left = { x: -29, y: 22 };
const corner = { x: 31, y: -37 };
const seed: Piece = { ...makhana, ...corner, w: 25, r: 12 };

/** One ingredient and one roasted makhana per flavour. */
export const PIECES: Record<string, [Piece, Piece]> = {
  rasam: [{ ...tomatoWedge, ...left, w: 34, r: -12 }, seed],
  "curry-leaves": [{ ...leafSprig, ...left, w: 33, r: -14 }, seed],
  "thai-chilli": [{ ...chilliFresh2, ...left, w: 36, r: -50 }, seed],
  chettinadu: [{ ...chilliDriedLong, ...left, w: 36, r: -50 }, seed],
  // No photos of these yet: the drawn ingredient.
  "sweet-tamarind": [{ ...art("tamarind"), ...left, w: 31, r: -16 }, seed],
  "mac-cheese": [{ ...art("cheese"), ...left, w: 30, r: -10 }, seed],
  tiramisu: [{ ...art("coffee"), ...left, w: 25, r: -18 }, seed],
};

export const pieces = (id: string): Piece[] => PIECES[id] ?? [seed];

/** Flavour cutouts from scripts/prep-hover-makhana.mjs, numbered in their source folders. */
const HOVER_MAKHANA: Record<string, { folder: string; count: number; offset?: number }> = {
  rasam: { folder: "rasam-sweet-tamarind", count: 10 },
  "sweet-tamarind": { folder: "rasam-sweet-tamarind", count: 10, offset: 1 },
  "mac-cheese": { folder: "mac-cheese", count: 9 },
  "curry-leaves": { folder: "curry-leaves", count: 8 },
  chettinadu: { folder: "chettinadu", count: 9 },
  "thai-chilli": { folder: "thai-chilli", count: 9 },
};
const DEFAULT_HOVER_MAKHANA = [photo("makhana-seam", 320, 305), photo("makhana-round", 320, 318), photo("makhana-round-2", 318, 320)];

/*
 * The front lip of the open pack, on the card: the top edge of the coloured band across the front
 * panel, traced off the renders (scripts/prep-hover-packs.mjs, all six match) and mapped through
 * openShot in lib/products, left to right, in cqw from the pack's centre. Products.module.css
 * clips the shot's front panel along the same line, and the makhana sit between the pack and
 * that front panel: inside the mouth they're cut off by the lip, above it they're in front.
 */
const LIP: [number, number][] = [
  [-13.2, -46.9], [-8.56, -43], [-3.23, -38.87], [3.44, -34.74], [10.11, -31.54],
  [16.77, -29.14], [23.44, -27.14], [30.11, -25.4], [36.77, -25], [40.11, -24.2],
];

/** The point u of the way along the lip (0 left end, 1 right end), and the way out of the pack there. */
function lipAt(u: number) {
  const seg = LIP.slice(1).map((p, i) => Math.hypot(p[0] - LIP[i][0], p[1] - LIP[i][1]));
  let left = Math.min(1, Math.max(0, u)) * seg.reduce((a, b) => a + b, 0), i = 0;
  while (i < seg.length - 1 && left > seg[i]) left -= seg[i++];
  const [a, b] = [LIP[i], LIP[i + 1]], t = left / seg[i];
  const tx = (b[0] - a[0]) / seg[i], ty = (b[1] - a[1]) / seg[i];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx, ty, ox: ty, oy: -tx };
}

/*
 * Where they end up. u is how far along the lip, d how far out of the pack from there, w the
 * width, all in cqw. The inner ones sit just above the lip, so the front panel hides their lower
 * part: they're still coming out. The rest rise above the mouth, a little fountain, staying low
 * as the filters sit not far above the card.
 */
type Slot = { u: number; d: number; w: number; inner?: boolean };
const SLOTS: Slot[] = [
  { u: .32, d: 1.5, w: 11, inner: true },
  { u: .55, d: 2, w: 11.5, inner: true },
  { u: .77, d: 1.5, w: 10.5, inner: true },
  { u: .43, d: 9, w: 13 },
  { u: .25, d: 14, w: 10 },
  { u: .66, d: 12, w: 11 },
  { u: .5, d: 19, w: 9 },
  { u: .14, d: 6.5, w: 10 },
  { u: .87, d: 8, w: 10 },
];
/** How far inside the pack, under the lip, each one waits while the card is closed. */
const TUCK = 8;

/** A small seeded generator, so the server and the browser scatter a flavour's makhana the same way. */
function rng(id: string) {
  let a = [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761), 1779033703) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The makhana for a card with a hover shot, coming up out of the empty pack's mouth one by one.
 * Size, angle, a little of its spot and how it floats are picked at random, seeded by the flavour,
 * so no two pieces move in step and no two flavours scatter alike.
 */
export function floaters(id: string): Piece[] {
  const r = rng(id);
  const cutouts = HOVER_MAKHANA[id];
  const between = (lo: number, hi: number) => Math.round((lo + (hi - lo) * r()) * 100) / 100;
  const round = (n: number) => Math.round(n * 100) / 100;
  return SLOTS.map((s, i): Piece => {
    const lip = lipAt(s.u + between(-.03, .03));
    const d = s.d + (s.inner ? between(-.5, .5) : between(-1, 1));
    // The outer ones drift up and a little sideways, turning; the inner ones hold still.
    const amp = between(1.8, 3.2), side = between(-1.2, 1.2);
    // Keep the artwork draw in the sequence so each slot retains its motion and size.
    const fallback = DEFAULT_HOVER_MAKHANA[Math.floor(r() * DEFAULT_HOVER_MAKHANA.length)];
    const image = cutouts
      ? photo(`hover-makhana/${cutouts.folder}/${(i + (cutouts.offset ?? 0)) % cutouts.count + 1}`, 240, 240)
      : fallback;
    return {
      ...image,
      x: round(lip.x + d * lip.ox), y: round(lip.y + d * lip.oy), w: Math.round(s.w * between(.9, 1.1) * 10) / 10, r: between(-40, 40),
      burst: {
        x0: round(lip.x - TUCK * lip.ox), y0: round(lip.y - TUCK * lip.oy),
        d: between(3, 5), delay: -between(0, 4), fx: round(amp * lip.ox + side * lip.tx), fy: round(amp * lip.oy + side * lip.ty),
        spin: between(6, 16) * (r() < .5 ? -1 : 1), inner: s.inner,
      },
    };
  });
}
