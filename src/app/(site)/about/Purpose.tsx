"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CLAIMS } from "@/components/home/About";
import ui from "@/components/home/ui.module.css";
import styles from "./purpose.module.css";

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
const AUTOPLAY_MS = 6000;

export function Purpose() {
  const root = useRef<HTMLElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  const pagination = useRef<HTMLDivElement>(null);
  const active = useRef(0);
  const elapsed = useRef(0);
  const scrollTarget = useRef<number | null>(null);
  const [activeCard, setActiveCard] = useState(0);

  const goTo = useCallback((index: number) => {
    const rail = cards.current;
    const card = rail?.children[index] as HTMLElement | undefined;
    if (!rail || !card) return;
    elapsed.current = 0;
    pagination.current?.style.setProperty("--progress", "0");
    active.current = index;
    setActiveCard(index);
    const left = card.offsetLeft - (rail.clientWidth - card.clientWidth) / 2;
    scrollTarget.current = Math.abs(rail.scrollLeft - left) > 2 ? index : null;
    rail.scrollTo({
      left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    const section = root.current;
    const rail = cards.current;
    if (!section || !rail) return;

    const phone = window.matchMedia("(max-width: 799px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let hovered = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.3 });
    observer.observe(section);

    let entered = false;
    let entranceObserver: IntersectionObserver | null = null;
    const syncEntrance = () => {
      entranceObserver?.disconnect();
      entranceObserver = null;
      if (phone.matches || reducedMotion.matches) {
        section.removeAttribute("data-enter-ready");
        section.removeAttribute("data-entered");
        return;
      }
      section.setAttribute("data-enter-ready", "");
      if (entered) {
        section.setAttribute("data-entered", "");
        return;
      }
      entranceObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        entered = true;
        section.setAttribute("data-entered", "");
        entranceObserver?.disconnect();
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
      entranceObserver.observe(section);
    };
    syncEntrance();
    phone.addEventListener("change", syncEntrance);
    reducedMotion.addEventListener("change", syncEntrance);

    const syncActive = () => {
      if (!phone.matches) return;
      if (scrollTarget.current !== null) {
        const target = rail.children[scrollTarget.current] as HTMLElement;
        const left = target.offsetLeft - (rail.clientWidth - target.clientWidth) / 2;
        if (Math.abs(rail.scrollLeft - left) > 3) return;
        scrollTarget.current = null;
        elapsed.current = 0;
        pagination.current?.style.setProperty("--progress", "0");
      }
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let nearest = 0;
      let distance = Infinity;
      Array.from(rail.children).forEach((child, index) => {
        const card = child as HTMLElement;
        const nextDistance = Math.abs(card.offsetLeft + card.clientWidth / 2 - center);
        if (nextDistance < distance) { nearest = index; distance = nextDistance; }
      });
      if (nearest !== active.current) {
        elapsed.current = 0;
        pagination.current?.style.setProperty("--progress", "0");
        active.current = nearest;
        setActiveCard(nearest);
      }
    };
    const markInteraction = () => {
      scrollTarget.current = null;
      elapsed.current = 0;
      pagination.current?.style.setProperty("--progress", "0");
    };
    const finishScroll = () => {
      if (scrollTarget.current === null) return;
      scrollTarget.current = null;
      elapsed.current = 0;
      pagination.current?.style.setProperty("--progress", "0");
      syncActive();
    };
    const enter = (event: PointerEvent) => { if (event.pointerType === "mouse") hovered = true; };
    const leave = (event: PointerEvent) => { if (event.pointerType === "mouse") hovered = false; };
    rail.addEventListener("scroll", syncActive, { passive: true });
    rail.addEventListener("scrollend", finishScroll);
    rail.addEventListener("pointerdown", markInteraction);
    section.addEventListener("pointerenter", enter);
    section.addEventListener("pointerleave", leave);

    let frame = 0;
    let lastFrame = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(now - lastFrame, 100);
      lastFrame = now;
      const paused = !phone.matches || reducedMotion.matches || !visible || hovered || document.hidden ||
        scrollTarget.current !== null ||
        section.querySelector(":focus-visible") !== null;
      if (!paused) {
        elapsed.current += delta;
        if (elapsed.current >= AUTOPLAY_MS) goTo((active.current + 1) % CARDS.length);
      }
      pagination.current?.style.setProperty("--progress", String(Math.min(elapsed.current / AUTOPLAY_MS, 1)));
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      entranceObserver?.disconnect();
      phone.removeEventListener("change", syncEntrance);
      reducedMotion.removeEventListener("change", syncEntrance);
      rail.removeEventListener("scroll", syncActive);
      rail.removeEventListener("scrollend", finishScroll);
      rail.removeEventListener("pointerdown", markInteraction);
      section.removeEventListener("pointerenter", enter);
      section.removeEventListener("pointerleave", leave);
    };
  }, [goTo]);

  return (
    <section ref={root} className={styles.section} aria-labelledby="purpose-title">
      <div className={styles.glow} aria-hidden="true">
        <span className={styles.blob} /><span className={styles.blob} /><span className={styles.blob} />
      </div>
      <header className={`${ui.shell} ${styles.head}`}>
        <h2 id="purpose-title" className={`${ui.display} ${styles.title}`}>What we&rsquo;re here for.</h2>
      </header>
      <div className={styles.stage}>
        <ul ref={cards} className={styles.cards}>
          {CARDS.map((c) => (
            <li key={c.kind} className={styles.card} data-kind={c.kind} aria-labelledby={`purpose-${c.kind}`}>
              <div className={styles.face}>
                <h3 id={`purpose-${c.kind}`} className={`${ui.display} ${styles.cardTitle}`}>{c.title}</h3>
                <p className={styles.lead}>{c.lead}</p>
                {"body" in c && <p className={styles.body}>{c.body}</p>}
                {"steps" in c && <ol className={styles.steps}>{c.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
                {"claims" in c && <ul className={styles.claims}>{c.claims.map((s) => <li key={s}>{s}</li>)}</ul>}
              </div>
            </li>
          ))}
        </ul>
        <div ref={pagination} className={styles.pagination} aria-label="Choose a card">
          {CARDS.map((card, index) => (
            <button key={card.kind} type="button" className={styles.dot}
              aria-label={`Show ${card.title}`} aria-current={activeCard === index ? "true" : undefined}
              onClick={() => goTo(index)}>
              <span className={styles.dotTrack} aria-hidden="true"><span className={styles.dotFill} /></span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
