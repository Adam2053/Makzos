"use client";

import { useRef } from "react";
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from "@/lib/motion";
import ui from "@/components/home/ui.module.css";
import styles from "./about.module.css";

/**
 * The name, read as a sentence. Bracketed letters are the ones that make the name:
 * MAK (makhana) + Z O (zero). The ’S comes last, on its own, once the makhana has taken the O's place.
 */
const SENTENCE = "[MAK]hana with [Z]er[O] compromise that you can relate with.";
const PLAIN = SENTENCE.replace(/[[\]]/g, "");
const WORDS = SENTENCE.split(" ").map((w) => {
  const chars: { c: string; lead: boolean }[] = [];
  let lead = false;
  for (const c of w) {
    if (c === "[") lead = true;
    else if (c === "]") lead = false;
    else chars.push({ c, lead });
  }
  return chars;
});

/** MAKZO’S, letter by letter: `lead` letters are flown in from the sentence, the O becomes the logo's makhana. */
const FINAL: { c: string; kind: "lead" | "seed" | "tick" }[] = [
  { c: "M", kind: "lead" }, { c: "A", kind: "lead" }, { c: "K", kind: "lead" }, { c: "Z", kind: "lead" },
  { c: "O", kind: "seed" }, { c: "’S", kind: "tick" },
];
const SEED_AT = FINAL.findIndex((f) => f.kind === "seed");
/**
 * The audience round the name, in the corners of the stage: who sits where, and which way each
 * drifts in (towards the word) as the name forms. Brand illustrations from public/brand/illustrations.
 */
const CAST = [
  { id: "woman", w: 2696, h: 2606, dx: 1, dy: 1, spin: 3 },
  { id: "man", w: 2439, h: 2606, dx: -1, dy: 1, spin: -3 },
  { id: "cat", w: 2255, h: 2555, dx: 1, dy: -1, spin: -2 },
  { id: "plate", w: 2721, h: 2575, dx: -1, dy: -1, spin: 4 },
] as const;

/** How much the finished name grows at the end. */
const GROW = 1.12;
/** The logo's makhana: its body is the lower part of the drawing, the burst above it. Where its body's centre sits, down the image. */
const SEED_BODY_Y = 0.67;
/** The name's letters' colour before they land (the brand's Paprika). */
const PAPRIKA = "#ea4b2b";

/**
 * The name reveal, on white: the quote, centred, the five letters that start the name picked out
 * in Paprika. It rises in when it arrives; then, pinned and scrubbed, everything that isn't the
 * name sinks into the white, the name's letters zip together into MAKZO'S and turn the logo's
 * black, the O becomes the logo's makhana and eases MAKZ and 'S apart to make room for itself, and
 * the finished name breathes larger. Four brand illustrations sit in the corners round it and lean
 * in as it forms. Every move is a smooth ease, no bounces. Reduced motion gets the plain quote.
 */
export function NameBuild() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const build = q(`.${styles.build}`)[0] as HTMLElement;
      const leads = q(`.${styles.ch}[data-lead]`) as HTMLElement[];
      const rest = q(`.${styles.ch}:not([data-lead])`) as HTMLElement[];
      const targets = q(`.${styles.targetCh}[data-from]`) as HTMLElement[];
      // Stays visibility: hidden (CSS); the ’ and the makhana inside it show on their own.
      const word = q(`.${styles.targetWord}`)[0] as HTMLElement;
      const tick = q(`.${styles.targetTick}`)[0] as HTMLElement;
      const seed = q(`.${styles.targetSeed}`)[0] as HTMLElement;
      const slot = targets[SEED_AT];
      const stage = root.current!;

      // Offsets within .build ignore transforms, so they stay true at any point of the scrub.
      const pos = (el: HTMLElement) => {
        let x = 0, y = 0, n: HTMLElement | null = el;
        while (n && n !== build) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
        return { x, y };
      };
      const size = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize);
      const dx = (i: number) => pos(targets[i]).x - pos(leads[i]).x;
      const dy = (i: number) => pos(targets[i]).y - pos(leads[i]).y;
      const k = (i: number) => size(targets[i]) / size(leads[i]);
      // How far each side moves over: half the makhana's extra width over the O, plus a breath.
      const push = () => Math.max(0, (seed.offsetWidth - slot.offsetWidth) / 2) + size(word) * 0.06;
      // How late a letter steps up or down: by how many lines it has to travel.
      const late = (i: number) => Math.min(1, Math.abs(dy(i)) / size(leads[i])) * 0.45;
      // Which side of the makhana a letter sits on: MAKZ go left, ’S go right.
      const side = (i: number) => (i < SEED_AT ? -1 : 1);

      // 1. The audience rises in round the edges, and the quote, letter by letter, out of a soft blur.
      const cast = q(`.${styles.castItem}`) as HTMLElement[];
      gsap.from(cast, {
        autoAlpha: 0, scale: 0.8, duration: 1.1, ease: "power3.out", stagger: 0.09,
        scrollTrigger: { trigger: build, start: "top 85%", once: true },
      });
      gsap.from(q(`.${styles.pop}`), {
        yPercent: 35, autoAlpha: 0, filter: "blur(10px)", duration: 1.1, ease: "power3.out",
        stagger: { each: 0.018, from: "start" },
        scrollTrigger: { trigger: build, start: "top 80%", once: true },
        clearProps: "filter",
      });

      // Letters move on transforms and opacity only, each on its own GPU layer: nothing repaints
      // or reflows while the scroll scrubs, so it stays smooth on phones too.
      const pops = leads.map((l) => l.querySelector(`.${styles.pop}`) as HTMLElement);
      gsap.set([...leads, ...rest], { force3D: true });
      gsap.set(leads, { transformOrigin: "0 0" });
      gsap.set(rest, { transformOrigin: "50% 55%" });
      // Opacity, not autoAlpha: the ’ sits inside the hidden target word, so it must keep its own visibility.
      // Centred on its body by GSAP, not CSS `translate`: GSAP folds that into its transform in
      // pixels the first time it touches the image, and before the image loads its height is 0.
      gsap.set(seed, { xPercent: -50, yPercent: -SEED_BODY_Y * 100, transformOrigin: `50% ${SEED_BODY_Y * 100}%` });

      // 2. Pinned and scrubbed, one timeline, with a short catch-up so a flick of the wheel or
      // the thumb still glides instead of jumping.
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          // Touch scrolling already glides on its own momentum, so a phone gets a shorter catch-up:
          // the letters stay with the thumb instead of trailing behind it.
          trigger: stage, start: "top top", end: "+=260%", scrub: window.matchMedia("(pointer: coarse)").matches ? 0.45 : 1,
          pin: true, anticipatePin: 1, invalidateOnRefresh: true, fastScrollEnd: true,
        },
      });
      // Every scrubbed move is a fromTo with both ends written out. A plain `to` records its start
      // from wherever the letters happen to be when the timeline is measured, and phones re-measure
      // often (the address bar showing and hiding, the font arriving): the start would then be a
      // half-moved letter, and scrolling back up would leave the quote broken. Later moves on the
      // same letters don't render on creation, so they can't overwrite the earlier ones.
      const later = { immediateRender: false };
      const others = leads.filter((_, i) => i !== SEED_AT);
      const at = (i: number) => (i < SEED_AT ? i : i + 1);

      // A beat to read the sentence. Then everything that isn't the name sinks into the white,
      // fading and shrinking, from the outside in.
      tl.to({}, { duration: 0.25 })
        .fromTo(rest, { autoAlpha: 1, scale: 1, yPercent: 0 }, {
          autoAlpha: 0, scale: 0.35, yPercent: 12, duration: 0.8, ease: "power2.in",
          stagger: { amount: 0.45, from: "edges" },
        }, 0.25)
        // The name zips together into the wordmark, growing and turning from Paprika to the logo's
        // black as it lands. A letter from another line takes an L-shaped path: along its own line
        // first, then up or down into place once the word has formed there, so it never cuts
        // across another letter.
        .fromTo(leads, { x: 0 }, { x: (i) => dx(i), duration: 1.05, ease: "expo.inOut" }, 0.75)
        .fromTo(leads, { y: 0, scale: 1 }, { y: (i) => dy(i), scale: (i) => k(i), duration: 0.75, ease: "power3.inOut", stagger: (i) => late(i) }, 0.8)
        .fromTo(pops, { color: PAPRIKA }, { color: "#000000", duration: 0.6, ease: "sine.inOut", stagger: (i) => late(i) }, 1.2)
        // The ’S comes last, once the makhana is in (below); hidden until then.
        .fromTo(tick, { opacity: 0, y: "-0.12em" }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, 2.7);

      // 3. The O becomes the logo's makhana. The O shrinks to its own centre (its origin is the
      // top-left corner, so it slides by half its size as it goes)...
      const o = leads[SEED_AT];
      tl.fromTo(o, { scale: () => k(SEED_AT), autoAlpha: 1, x: () => dx(SEED_AT), y: () => dy(SEED_AT) }, {
        scale: 0, autoAlpha: 0, duration: 0.4, ease: "power2.in",
        x: () => dx(SEED_AT) + slot.offsetWidth / 2, y: () => dy(SEED_AT) + slot.offsetHeight / 2, ...later,
      }, 2.15)
        // ...the makhana rolls in to take its place...
        .fromTo(seed, { opacity: 0, scale: 0, rotation: -120 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: "power3.out", ...later }, 2.3)
        // ...and the letters either side ease over to make room for it, nearest first.
        .fromTo(others, { x: (i) => dx(at(i)) }, {
          x: (i) => dx(at(i)) + side(at(i)) * push(), duration: 0.6, ease: "power3.out",
          stagger: (i) => Math.abs(at(i) - SEED_AT) * 0.03, ...later,
        }, 2.35)
        .fromTo(tick, { x: 0 }, { x: () => push(), duration: 0.6, ease: "power3.out", ...later }, 2.38)
        // 4. The finished name breathes larger, from its own centre, as the line comes up under it.
        .fromTo(build, { scale: 1 }, { scale: GROW, duration: 0.8, ease: "sine.inOut", transformOrigin: () => `50% ${word.offsetTop + word.offsetHeight / 2}px` }, 2.95)
        .fromTo(q(`.${styles.targetLine}`), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, 3.1)
        .to({}, { duration: 0.45 });
      // Through all of it the audience leans in a little towards the word, each its own way
      // (position and turn only: the intro owns their opacity and size).
      tl.fromTo(cast, { x: 0, y: 0, rotation: 0 }, {
        x: (i) => CAST[i].dx * 10, y: (i) => CAST[i].dy * 8, rotation: (i) => CAST[i].spin,
        duration: 3.2, ease: "sine.inOut",
      }, 0.2);

      // This pin can be created after later ones (hot reload, remounts); put every trigger back
      // in page order so the pins below account for this one's scroll length. Then re-measure
      // once the display face has loaded.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      document.fonts?.ready.then(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <div ref={root} className={styles.nameStage}>
      <div className={styles.cast} aria-hidden="true">
        {CAST.map((c) => (
          // eslint-disable-next-line @next/next/no-img-element -- plain SVG art, sized by CSS
          <img key={c.id} src={`/brand/illustrations/${c.id}.svg`} alt="" width={c.w} height={c.h} className={styles.castItem} data-cast={c.id} draggable={false} />
        ))}
      </div>
      <div className={ui.shell}>
        <div className={styles.build}>
          <h2 id="name-title" className={styles.srOnly}>What&rsquo;s in the name</h2>
          <p className={`${ui.display} ${styles.sentence}`} aria-label={PLAIN}>
            {WORDS.map((w, i) => (
              <span key={i}>
                {i > 0 && " "}
                <span className={styles.wordChunk} aria-hidden="true">
                  {w.map(({ c, lead }, ci) => (
                    <span key={ci} className={styles.ch} data-lead={lead || undefined}>
                      <span className={styles.pop}>{c}</span>
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </p>
          <div className={styles.target} aria-hidden="true">
            <p className={`${ui.display} ${styles.targetWord}`}>
              {FINAL.map((f, i) =>
                f.kind === "tick" ? (
                  <span key={i} className={`${styles.targetCh} ${styles.targetTick}`}>{f.c}</span>
                ) : (
                  <span key={i} className={styles.targetCh} data-from>
                    {f.c}
                    {f.kind === "seed" && (
                      // eslint-disable-next-line @next/next/no-img-element -- sized in em against the word
                      <img src="/brand/letter-o.png" alt="" width={246} height={296} className={styles.targetSeed} />
                    )}
                  </span>
                ),
              )}
            </p>
            <p className={`${ui.display} ${styles.targetLine}`}>{PLAIN}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
