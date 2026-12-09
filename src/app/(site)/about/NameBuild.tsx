"use client";

import { useRef } from "react";
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from "@/lib/motion";
import ui from "@/components/home/ui.module.css";
import styles from "./about.module.css";

/**
 * The name, read as a sentence. Bracketed letters are the ones that make the name:
 * MAK (makhana) + Z O (zero). The ’S comes last, once those letters have formed the name.
 */
const SENTENCE = "[MAK]hana with [Z]er[O] compromise";
const PLAIN = SENTENCE.replace(/[[\]]/g, "");
const SUBTEXT = "Makhana with zero compromise that you can relate with.";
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

const FINAL = ["M", "A", "K", "Z", "O"] as const;
const SEED_AT = FINAL.length - 1;
/** How much the finished name grows at the end. */
const GROW = 1.12;
/** The makhana illustration's optical centre sits below its bounding box centre. */
const SEED_BODY_Y = 0.67;
/** The name's letters' colour before they land (the brand's Paprika). */
const PAPRIKA = "#ea4b2b";

/**
 * The composition opens the pinned stage. Scrolling fades it into the quote, then everything that isn't the
 * name sinks into the white. The selected letters follow curved paths into MAKZO’S, keeping the
 * same heavy Boomme capitals. The O makes room for the illustrated makhana. Reduced motion gets the plain quote.
 */
export function NameBuild() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const build = q(`.${styles.build}`)[0] as HTMLElement;
      const composition = q(`.${styles.composition}`)[0] as HTMLElement;
      const sentence = q(`.${styles.sentence}`)[0] as HTMLElement;
      const leads = q(`.${styles.ch}[data-lead]`) as HTMLElement[];
      const rest = q(`.${styles.ch}:not([data-lead])`) as HTMLElement[];
      const targets = q(`.${styles.targetCh}[data-from]`) as HTMLElement[];
      // The invisible word supplies the final positions for the moving letters.
      const word = q(`.${styles.targetWord}`)[0] as HTMLElement;
      const mark = q(`.${styles.targetMark}`)[0] as HTMLElement;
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
      // How late a letter steps up or down: by how many lines it has to travel.
      const late = (i: number) => Math.min(1, Math.abs(dy(i)) / size(leads[i])) * 0.45;
      // A lifted midpoint gives MAK a visible arc instead of a straight trip across the frame.
      const arc = () => Math.min(110, stage.clientHeight * 0.12);
      const midX = (i: number) => dx(i) * 0.46 + (i - 2) * 10;
      const midY = (i: number) => dy(i) * 0.45 + (i < 3 ? -arc() * (0.7 + i * 0.12) : arc() * 0.28);
      const midScale = (i: number) => 1 + (k(i) - 1) * 0.48;
      const push = () => Math.max(0, (seed.offsetWidth - slot.offsetWidth) / 2) + size(word) * 0.06;
      const side = (i: number) => (i < SEED_AT ? -1 : 1);

      // Letters move on transforms and opacity only, each on its own GPU layer: nothing repaints
      // or reflows while the scroll scrubs, so it stays smooth on phones too.
      const pops = leads.map((l) => l.querySelector(`.${styles.pop}`) as HTMLElement);
      gsap.set([...leads, ...rest], { force3D: true });
      gsap.set(leads, { transformOrigin: "0 0" });
      gsap.set(rest, { transformOrigin: "50% 55%" });
      gsap.set(seed, { xPercent: -50, yPercent: -SEED_BODY_Y * 100, transformOrigin: `50% ${SEED_BODY_Y * 100}%` });
      // 2. Pinned and scrubbed, one timeline, with a short catch-up so a flick of the wheel or
      // the thumb still glides instead of jumping.
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          // Touch scrolling already glides on its own momentum, so a phone gets a shorter catch-up:
          // the letters stay with the thumb instead of trailing behind it.
          trigger: stage, start: "top top", end: "+=400%", scrub: window.matchMedia("(pointer: coarse)").matches ? 0.35 : 0.8,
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

      // The artwork has a short reading beat, then hands the frame to the quote.
      const NAME_START = 1.9;
      tl.to({}, { duration: 0.42 })
        .fromTo(composition, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.94, duration: 0.55, ease: "sine.inOut" }, 0.42)
        .fromTo(sentence, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power2.out" }, 1.0)
        .to({}, { duration: 0.35 });

      // A beat to read the sentence. Then everything that isn't the name sinks into the white,
      // fading and shrinking, from the outside in.
      tl.fromTo(rest, { autoAlpha: 1, scale: 1, yPercent: 0 }, {
          autoAlpha: 0, scale: 0.35, yPercent: 12, duration: 0.8, ease: "power2.in",
          stagger: { amount: 0.45, from: "edges" },
        }, NAME_START + 0.25)
        // Two eased legs make the letters travel in an arc; the second starts at each letter's
        // actual midpoint so refreshing the pin on a phone cannot change its path.
        .fromTo(leads, { x: 0, y: 0, scale: 1 }, {
          x: (i) => midX(i), y: (i) => midY(i), scale: (i) => midScale(i),
          duration: 0.55, ease: "sine.inOut", stagger: (i) => late(i),
        }, NAME_START + 0.72)
        .fromTo(leads, { x: (i) => midX(i), y: (i) => midY(i), scale: (i) => midScale(i) }, {
          x: (i) => dx(i), y: (i) => dy(i), scale: (i) => k(i),
          duration: 0.75, ease: "sine.inOut", stagger: (i) => late(i), ...later,
        }, NAME_START + 1.27)
        .fromTo(pops, { color: PAPRIKA }, { color: "#000000", duration: 0.6, ease: "sine.inOut", stagger: (i) => late(i) }, NAME_START + 1.2)
        // The O becomes the makhana while the other letters make room for its wider shape.
        .fromTo(leads[SEED_AT], { scale: () => k(SEED_AT), autoAlpha: 1, x: () => dx(SEED_AT), y: () => dy(SEED_AT) }, {
          scale: 0, autoAlpha: 0, duration: 0.4, ease: "power2.in",
          x: () => dx(SEED_AT) + slot.offsetWidth / 2, y: () => dy(SEED_AT) + slot.offsetHeight / 2, ...later,
        }, NAME_START + 2.55)
        .fromTo(seed, { opacity: 0, scale: 0, rotation: -120 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: "power3.out", ...later }, NAME_START + 2.7)
        .fromTo(others, { x: (i) => dx(at(i)) }, {
          x: (i) => dx(at(i)) + side(at(i)) * push(), duration: 0.6, ease: "power3.out",
          stagger: (i) => Math.abs(at(i) - SEED_AT) * 0.03, ...later,
        }, NAME_START + 2.75)
        .fromTo(tick, { opacity: 0, y: "-0.12em", x: 0 }, { opacity: 1, y: 0, x: () => push(), duration: 0.5, ease: "power3.out" }, NAME_START + 3.1)
        .fromTo(build, { scale: 1 }, { scale: GROW, duration: 0.8, ease: "sine.inOut", transformOrigin: () => `50% ${mark.offsetTop + word.offsetTop + word.offsetHeight / 2}px` }, NAME_START + 3.6)
        .fromTo(q(`.${styles.targetLine}`), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, NAME_START + 3.75)
        .to({}, { duration: 0.45 });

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
      <div className={styles.composition} aria-hidden="true">
        <picture className={styles.compositionPicture}>
          <source media="(max-width: 700px)" srcSet="/brand/about-composition-mobile.webp" />
          <img src="/brand/about-composition.webp" alt="" width={2200} height={1467} className={styles.compositionArt} draggable={false} />
        </picture>
      </div>
      <div className={ui.shell}>
        <div className={styles.build}>
          <h2 id="name-title" className={styles.srOnly}>What&rsquo;s in the name</h2>
          <p className={`${ui.display} ${styles.sentence}`} aria-label={PLAIN}>
            {WORDS.map((w, i) => (
              <span key={i} className={styles.sentenceRow} data-row={i} aria-hidden="true">
                {w.map(({ c, lead }, ci) => (
                  <span key={ci} className={styles.ch} data-lead={lead || undefined}>
                    <span className={styles.pop}>{c}</span>
                  </span>
                ))}
              </span>
            ))}
          </p>
          <div className={styles.target} aria-hidden="true">
            <div className={styles.targetMark}>
              <p className={styles.targetWord}>
                {FINAL.map((c, i) => (
                  <span key={c} className={styles.targetCh} data-from>
                    {c}
                    {i === SEED_AT && (
                      // eslint-disable-next-line @next/next/no-img-element -- the brand's illustrated makhana is sized against the text
                      <img src="/brand/letter-o.png" alt="" width={246} height={296} className={styles.targetSeed} />
                    )}
                  </span>
                ))}
                <span className={`${styles.targetCh} ${styles.targetTick}`}>&rsquo;S</span>
              </p>
            </div>
            <p className={`${ui.display} ${styles.targetLine}`}>{SUBTEXT}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
