"use client";

import { useRef } from "react";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from "@/lib/motion";
import styles from "./about.module.css";

gsap.registerPlugin(MotionPathPlugin);

const ART = "/brand/story-break";
const WIDTH = 1800;
const HEIGHT = 1013;
const FINAL_RISE = 7; // The final artwork lifts the mark by seven source pixels.
const CRACK_CROP = [1056, 320, 266, 286] as const;

// Pixel coordinates in the supplied frames. Cropping the original art keeps each
// moving piece exactly aligned with its printed position.
const PIECES = {
  oldO: ["00", 1110, 438, 232, 230],
  seed: ["04", 1110, 438, 232, 230],
  mak: ["04", 499, 164, 376, 124],
  z: ["04", 499, 439, 215, 226],
  wordmark: ["06", 244, 408, 813, 240],
  wholeSeed: ["03", 1056, 401, 208, 209],
  // The three rows of crack-parts.webp isolate the shell and chips from frame 06.
  crackBase: ["06", ...CRACK_CROP, 0],
  crackLid: ["06", ...CRACK_CROP, 1],
  crackBurst: ["06", ...CRACK_CROP, 2],
  apostrophe: ["06", 1327, 346, 46, 76],
  s: ["06", 1373, 382, 187, 206],
} as const;

type Piece = keyof typeof PIECES;
type Point = [xPercent: number, yPercent: number];

function arc(start: Point, control1: Point, control2: Point, end: Point) {
  return {
    type: "cubic",
    path: [start, control1, control2, end].map(([xPercent, yPercent]) => ({ xPercent, yPercent })),
  };
}

function ArtPiece({ piece }: { piece: Piece }) {
  const [frame, x, y, width, height, crackRow] = PIECES[piece];
  // The falling seed is filled so it can pass in front of the opening text.
  const isSeed = piece === "seed";
  let file = `frame-${frame}.webp`;
  let backgroundSize = `${100 * WIDTH / width}% ${100 * HEIGHT / height}%`;
  let backgroundPosition = `${100 * x / (WIDTH - width)}% ${100 * y / (HEIGHT - height)}%`;
  if (isSeed) {
    file = "seed-solid.webp";
    backgroundSize = "100% 100%";
    backgroundPosition = "center";
  }
  if (crackRow !== undefined) {
    file = "crack-parts.webp";
    backgroundSize = "100% 300%";
    backgroundPosition = `center ${crackRow * 50}%`;
  }

  return (
    <div className={styles.breakPiece} data-piece={piece} aria-hidden="true" style={{
      left: `${100 * x / WIDTH}%`,
      top: `${100 * y / HEIGHT}%`,
      width: `${100 * width / WIDTH}%`,
      height: `${100 * height / HEIGHT}%`,
      backgroundImage: `url(${ART}/${file})`,
      backgroundSize,
      backgroundPosition,
    }} />
  );
}

export function NameBuild() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const stage = root.current;
    if (!stage) return;
    const mm = gsap.matchMedia();

    mm.add(MOTION_OK, () => {
      const opening = stage.querySelector<HTMLElement>("[data-opening]")!;
      const highlighted = stage.querySelector<HTMLElement>("[data-highlighted]")!;
      const final = stage.querySelector<HTMLElement>("[data-final]")!;
      const piece = (name: Piece) => stage.querySelector<HTMLElement>(`[data-piece="${name}"]`)!;
      const oldO = piece("oldO");
      const seed = piece("seed");
      const mak = piece("mak");
      const z = piece("z");
      const wordmark = piece("wordmark");
      const wholeSeed = piece("wholeSeed");
      const crackBase = piece("crackBase");
      const crackLid = piece("crackLid");
      const crackBurst = piece("crackBurst");
      const apostrophe = piece("apostrophe");
      const s = piece("s");

      // Open a notch around the O while its identical crop takes its place.
      const [, x, y, , height] = PIECES.oldO;
      const left = 100 * x / WIDTH;
      const top = 100 * y / HEIGHT;
      const bottom = 100 * (y + height) / HEIGHT;
      gsap.set(opening, {
        clipPath: `polygon(0 0, 100% 0, 100% ${top}%, ${left}% ${top}%, ${left}% ${bottom}%, 100% ${bottom}%, 100% 100%, 0 100%)`,
      });
      gsap.set(oldO, { autoAlpha: 1 });
      gsap.set(seed, { xPercent: -105, yPercent: -194, rotation: -22, scale: 0.56 });
      gsap.set(wordmark, { yPercent: 100 * FINAL_RISE / PIECES.wordmark[4] });

      const tl = gsap.timeline({
        defaults: { ease: "sine.inOut" },
        scrollTrigger: {
          trigger: stage, start: "top top", end: "+=440%",
          scrub: window.matchMedia("(pointer: coarse)").matches ? 0.35 : 0.65,
          pin: true, anticipatePin: 1,
        },
      });

      // Both pieces share the impact cue. The O starts with a kick and speeds up
      // as it falls, while the makhana briefly recoils before settling in its place.
      tl.addLabel("drop", 0.3)
        .to(seed, { autoAlpha: 1, duration: 0.16 }, "drop")
        .to(seed, { xPercent: -42, rotation: -6, duration: 0.72, ease: "none" }, "drop")
        .to(seed, { yPercent: -80, scale: 1, duration: 0.72, ease: "power1.in" }, "drop")
        .addLabel("impact", "drop+=0.72")
        .to(oldO, { xPercent: 133, rotation: 104, duration: 0.82, ease: "none" }, "impact")
        .to(oldO, {
          yPercent: 353, duration: 0.82,
          ease: (p: number) => p * (0.34 + 0.66 * p),
        }, "impact")
        .to(oldO, { autoAlpha: 0, duration: 0.27 }, "impact+=0.55")
        .to(seed, { xPercent: 0, rotation: 0, duration: 0.62, ease: "power1.out" }, "impact")
        .to(seed, { yPercent: -107, duration: 0.21, ease: "power1.out" }, "impact")
        .to(seed, { yPercent: 0, duration: 0.41, ease: "power1.in" }, "impact+=0.21")

        // Overlay the aligned highlight art so the text changes colour without dimming.
        .addLabel("highlight", "impact+=0.88")
        .to(highlighted, { autoAlpha: 1, duration: 0.42 }, "highlight")
        .set([opening, seed], { autoAlpha: 0 }, "highlight+=0.42")
        .addLabel("isolate", "highlight+=0.65")
        .set([mak, z, seed], { autoAlpha: 1 }, "isolate")
        .to(highlighted, { autoAlpha: 0, duration: 0.55 }, "isolate")

        // Z clears the space first. MAK swings down, and the makhana rolls
        // through a higher arc so its arrival leads directly into the crack.
        .addLabel("assemble", "isolate+=0.53")
        .to(z, {
          motionPath: arc([0, 0], [59, 35], [175, 32], [165, -15]),
          scale: 0.9, duration: 0.94, ease: "power2.inOut",
        }, "assemble")
        .to(z, { rotation: 8, duration: 0.34 }, "assemble")
        .to(z, { rotation: -3, duration: 0.60, ease: "power2.out" }, "assemble+=0.34")
        .to(mak, {
          motionPath: arc([0, 0], [-39, -51], [-54, 220], [-35, 253]),
          scale: 1.66, duration: 0.93, ease: "power2.inOut",
        }, "assemble+=0.12")
        .to(mak, { rotation: -9, duration: 0.34 }, "assemble+=0.12")
        .to(mak, { rotation: -3, duration: 0.59, ease: "power2.out" }, "assemble+=0.46")
        .to(seed, {
          motionPath: arc([0, 0], [11, -99], [-12, -123], [-29, -21]),
          scale: 0.91, duration: 1.11, ease: "power1.inOut",
        }, "assemble+=0.12")
        .to(seed, { rotation: -28, duration: 0.59 }, "assemble+=0.12")
        .to(seed, { rotation: -3, duration: 0.52, ease: "power1.in" }, "assemble+=0.71")
        .to(wordmark, { autoAlpha: 1, duration: 0.16 }, "assemble+=1.02")
        .to([mak, z], { autoAlpha: 0, duration: 0.13 }, "assemble+=1.11")

        .addLabel("crack", "assemble+=1.28")
        .to(wholeSeed, { autoAlpha: 1, scaleX: 1.06, scaleY: 0.93, duration: 0.13 }, "crack-=0.13")
        .to(seed, { autoAlpha: 0, duration: 0.11 }, "crack-=0.06")
        .to(wholeSeed, { autoAlpha: 0, duration: 0.14 }, "crack")
        .to(wordmark, { yPercent: 0, duration: 0.46, ease: "power2.out" }, "crack")
        .fromTo(crackBase,
          { scale: 0.95, rotation: 6, xPercent: -2, yPercent: 4, transformOrigin: "35% 68%" },
          { scale: 1, rotation: 0, xPercent: 0, yPercent: 0, duration: 0.51, ease: "back.out(1.3)" }, "crack")
        .fromTo(crackLid,
          { scale: 0.84, rotation: -23, transformOrigin: "79% 44%" },
          { motionPath: arc([-15, 20], [-14, -6], [13, -19], [0, 0]),
            scale: 1, rotation: 0, duration: 0.57, ease: "power2.out" }, "crack")
        .fromTo(crackBurst,
          { scale: 0.3, xPercent: 6, yPercent: 17, transformOrigin: "59% 40%" },
          { scale: 1, xPercent: 0, yPercent: 0, duration: 0.43, ease: "back.out(1.5)" }, "crack+=0.06")
        .to([crackBase, crackLid], { autoAlpha: 1, duration: 0.13 }, "crack")
        .to(crackBurst, { autoAlpha: 1, duration: 0.17 }, "crack+=0.06")

        .addLabel("finish", "crack+=0.20")
        .fromTo(apostrophe,
          { rotation: -18 },
          { motionPath: arc([-60, 45], [-45, -60], [36, -42], [0, 0]),
            rotation: 0, duration: 0.42, ease: "power2.out" }, "finish")
        .fromTo(s,
          { rotation: -7, scale: 0.92 },
          { motionPath: arc([22, -15], [32, -24], [4, 15], [0, 0]),
            rotation: 0, scale: 1, duration: 0.52, ease: "power2.out" }, "finish+=0.06")
        .to(apostrophe, { autoAlpha: 1, duration: 0.16 }, "finish")
        .to(s, { autoAlpha: 1, duration: 0.23 }, "finish+=0.06")
        .set(final, { autoAlpha: 1 }, "finish+=0.58")
        .set([wordmark, crackBase, crackLid, crackBurst, apostrophe, s], { autoAlpha: 0 }, "finish+=0.58")
        .to({}, { duration: 0.72 });

      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <div ref={root} className={styles.nameStage}>
      <h2 id="name-title" className={styles.srOnly}>What&rsquo;s in the name</h2>
      <div className={styles.breakCanvas} role="img" aria-label="Makhana with zero compromise becomes Makzo’s. A makhana replaces the O, cracks open, and reveals the final logo.">
        {/* eslint-disable-next-line @next/next/no-img-element -- matched layers from the supplied key art */}
        <img src={`${ART}/frame-00.webp`} alt="" width={WIDTH} height={HEIGHT} data-opening
          className={`${styles.breakFrame} ${styles.breakOpening}`} draggable={false} />
        <ArtPiece piece="oldO" />
        <ArtPiece piece="mak" />
        <ArtPiece piece="z" />
        <ArtPiece piece="seed" />
        {/* eslint-disable-next-line @next/next/no-img-element -- matched layers from the supplied key art */}
        <img src={`${ART}/frame-02.webp`} alt="" width={WIDTH} height={HEIGHT} data-highlighted
          className={styles.breakFrame} draggable={false} />
        <ArtPiece piece="wordmark" />
        <ArtPiece piece="wholeSeed" />
        <ArtPiece piece="crackBase" />
        <ArtPiece piece="crackLid" />
        <ArtPiece piece="crackBurst" />
        <ArtPiece piece="apostrophe" />
        <ArtPiece piece="s" />
        {/* eslint-disable-next-line @next/next/no-img-element -- matched layers from the supplied key art */}
        <img src={`${ART}/frame-06.webp`} alt="" width={WIDTH} height={HEIGHT} data-final
          className={`${styles.breakFrame} ${styles.breakFinal}`} draggable={false} />
      </div>
    </div>
  );
}
