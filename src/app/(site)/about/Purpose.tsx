"use client";

import { useRef } from "react";
import { CLAIMS } from "@/components/home/About";
import { EASE, MOTION_OFF, MOTION_OK, ScrollTrigger, gsap, useGSAP } from "@/lib/motion";
import ui from "@/components/home/ui.module.css";
import styles from "./purpose.module.css";

/**
 * Vision, mission and promise, as a hand of three cards on black, the same deal as the product
 * page's pack cards. As the section comes into view the cards are dealt from one stack into a
 * fanned hand; hovering a card lifts it, clicking or tapping draws it out and brings it forward
 * while the rest blur, and another tap (or Escape, or a tap off it) puts it back. The words say
 * only what the brand already says: the belief, the dish-first making, the claims and the lab.
 *
 * Without motion the cards simply sit fanned, and still open on a tap.
 */
const CARDS = [
  {
    kind: "vision", title: "Vision",
    lead: "Snacking where choosing well never means giving up taste.",
    body: "Makhana is natural, nourishing and ready to carry any flavour we give it. We want it in every snack drawer, as craveable as the dishes it's built on.",
  },
  {
    kind: "mission", title: "Mission",
    lead: "Turn the dishes people already love into roasted makhana.",
    steps: ["Start from the dish, not a flavour code", "Roast it, never fry it", "Season it, seal it, test it"],
  },
  {
    kind: "promise", title: "Our promise",
    lead: "Nothing artificial. Nothing unnecessary.",
    claims: [...CLAIMS.filter((c) => c !== "Made with makhana."), "Every batch tested by an independent lab."],
  },
] as const;

export function Purpose() {
  const root = useRef<HTMLElement>(null);

  useGSAP((_, contextSafe) => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const table = q(`.${styles.table}`)[0] as HTMLElement;
    const cards = q(`.${styles.card}`) as HTMLElement[];
    const lifts = q(`.${styles.lift}`) as HTMLElement[];
    const still = () => window.matchMedia(MOTION_OFF).matches;

    /** The hand: cards turn about a point well below it, narrowed where the screen can't hold the spread. */
    const geo = () => {
      const cw = table.offsetWidth, W = el.clientWidth;
      let spread = 0.16, rot = 13;
      const reach = spread + 2.1 * Math.sin((rot * Math.PI) / 180);
      const k = Math.min(1, Math.max(0.2, ((W * 0.96) / cw - 1) / 2 / reach));
      spread *= k; rot *= k;
      return { cw, spread, rot };
    };
    const fan = (i: number) => { const g = geo(), o = i - 1; return { x: o * g.spread * g.cw, y: 0, rotation: o * g.rot }; };

    // ---------- Opening a card ----------
    let focused = -1;
    let dealt = false;
    const own: (gsap.core.Animation | null)[] = cards.map(() => null);
    const stop = (i: number) => { own[i]?.kill(); own[i] = null; };

    const putBack = contextSafe!((i: number) => {
      const card = cards[i];
      if (focused === i) { focused = -1; delete el.dataset.focus; }
      delete card.dataset.focus;
      stop(i);
      if (still()) { gsap.set(card, { ...fan(i), scale: 1 }); return; }
      card.dataset.returning = "";
      own[i] = gsap.timeline({ onComplete: () => { delete card.dataset.returning; gsap.set(lifts[i], { clearProps: "transform" }); own[i] = null; } })
        .to(lifts[i], { rotationX: 0, duration: 0.3 }, 0)
        .to(card, { ...fan(i), scale: 1, duration: 0.5, ease: "power3.inOut" }, 0);
    });

    const draw = contextSafe!((i: number) => {
      if (!dealt || focused === i) return;
      if (focused >= 0) putBack(focused);
      focused = i;
      const card = cards[i];
      const { cw } = geo(), ch = cw * 1.4, W = el.clientWidth, H = window.innerHeight;
      // As large as the screen allows; the card scales about its low pivot, so `y` lifts it back.
      const s = W < 600 ? Math.max(1, Math.min(1.35, (W * 0.88) / cw, (H * 0.8) / ch)) : Math.max(1, Math.min(1.25, (H * 0.8) / ch));
      const y = ch * (s - 1) - ch * 0.04;
      card.dataset.focus = ""; el.dataset.focus = "";
      stop(i);
      if (still()) { gsap.set(card, { x: 0, y, rotation: 0, scale: s }); return; }
      // Pulled up out of the hand, tipped back as a held card is, then brought forward and squared up.
      own[i] = gsap.timeline({ onComplete: () => { gsap.set(lifts[i], { clearProps: "transform" }); } })
        .to(card, { y: -ch * 0.2, duration: 0.2, ease: "power2.out" })
        .to(lifts[i], { rotationX: 14, transformPerspective: 1200, duration: 0.2, ease: "power2.out" }, 0)
        .to(card, { x: 0, y, rotation: 0, scale: s, duration: 0.6, ease: "back.out(1.4)" })
        .to(lifts[i], { rotationX: 0, duration: 0.6, ease: "back.out(2)" }, "<");
    });

    const off: (() => void)[] = [];
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Document, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      t.addEventListener(type, fn as EventListener);
      off.push(() => t.removeEventListener(type, fn as EventListener));
    };
    cards.forEach((card, i) => {
      on(card, "click", () => { if (focused === i) putBack(i); else draw(i); });
      on(card, "keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); card.click(); } });
    });
    on(el, "click", (e) => { if (focused >= 0 && !(e.target as Element).closest(`.${styles.card}`)) putBack(focused); });
    on(document, "keydown", (e) => { if (e.key === "Escape" && focused >= 0) putBack(focused); });

    const mm = gsap.matchMedia();
    mm.add({ ok: MOTION_OK, off: MOTION_OFF }, (ctx) => {
      const { ok } = ctx.conditions as { ok: boolean; off: boolean };
      const settle = () => { gsap.set(cards, { x: (i) => fan(i).x, y: 0, rotation: (i) => fan(i).rotation }); dealt = true; el.dataset.fanned = ""; };
      if (!ok) { settle(); return; }

      // The deal: the heading comes up, then the three cards slide out of one stack into the hand,
      // first to third. It plays each time the section comes into view and resets once it's gone.
      const deal = gsap.timeline({ paused: true, onComplete: () => { dealt = true; el.dataset.fanned = ""; } })
        .fromTo(q(`.${styles.title}`), { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: EASE })
        .fromTo(cards, { x: 0, y: 70, rotation: 0, autoAlpha: 0 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.06 }, 0.15)
        .to(cards, { x: (i) => fan(i).x, rotation: (i) => fan(i).rotation, duration: 0.9, ease: "power3.inOut", stagger: 0.08 }, 0.55)
        .fromTo(q(`.${styles.hint}`), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: EASE }, 1.3);
      deal.progress(0);
      const reset = () => {
        if (focused >= 0) { stop(focused); delete cards[focused].dataset.focus; focused = -1; delete el.dataset.focus; }
        cards.forEach((c, i) => { stop(i); delete c.dataset.returning; gsap.set(lifts[i], { clearProps: "transform" }); gsap.set(c, { scale: 1 }); });
        dealt = false; delete el.dataset.fanned; deal.pause(0);
      };
      const play = () => { if (deal.progress() === 0) deal.play(); };
      ScrollTrigger.create({ trigger: el, start: "top 65%", end: "bottom 35%", onEnter: play, onEnterBack: play });
      ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onLeave: reset, onLeaveBack: reset });
      // A resize moves the hand: put the cards where it now is.
      const refit = () => { if (dealt && focused < 0) gsap.set(cards, { x: (i) => fan(i).x, rotation: (i) => fan(i).rotation }); };
      ScrollTrigger.addEventListener("refresh", refit);
      return () => ScrollTrigger.removeEventListener("refresh", refit);
    });

    return () => { off.forEach((f) => f()); mm.revert(); };
  }, { scope: root });

  return (
    <section ref={root} className={styles.section} aria-labelledby="purpose-title">
      {/* Paprika light, always drifting, so the cards read as lifted off the black. */}
      <div className={styles.glow} aria-hidden="true">
        <span className={styles.blob} /><span className={styles.blob} /><span className={styles.blob} />
      </div>
      <header className={`${ui.shell} ${styles.head}`}>
        <h2 id="purpose-title" className={`${ui.display} ${styles.title}`}>What we&rsquo;re here for.</h2>
      </header>
      <div className={styles.stage}>
        <div className={styles.table}>
          <ul className={styles.cards}>
            {CARDS.map((c, i) => (
              <li key={c.kind} className={styles.card} data-kind={c.kind} style={{ "--i": i } as React.CSSProperties}
                tabIndex={0} aria-labelledby={`purpose-${c.kind}`}>
                <div className={styles.lift}>
                  <div className={styles.face}>
                    <h3 id={`purpose-${c.kind}`} className={`${ui.display} ${styles.cardTitle}`}>{c.title}</h3>
                    <p className={styles.lead}>{c.lead}</p>
                    {"body" in c && <p className={styles.body}>{c.body}</p>}
                    {"steps" in c && (
                      <ol className={styles.steps}>{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                    )}
                    {"claims" in c && (
                      <ul className={styles.claims}>{c.claims.map((s) => <li key={s}>{s}</li>)}</ul>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className={styles.hint}>
            <span className={styles.hintFine}>Click a card to open it.</span>
            <span className={styles.hintTouch}>Tap a card to open it.</span>
          </p>
        </div>
      </div>
    </section>
  );
}
