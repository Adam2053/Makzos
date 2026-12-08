"use client";

import { useRef } from "react";
import { MOTION_OK, gsap, useGSAP } from "@/lib/motion";
import ui from "@/components/home/ui.module.css";
import styles from "./about.module.css";

/** The guide's purpose (D4, brand overview), set as one statement that lights up word by word as you read down. */
const BELIEF = "Choosing well should never mean giving up taste. Makhana proves it can’t: natural, nourishing, and ready to carry any flavour we give it.";

export function Belief() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap.fromTo(q(`.${styles.beliefWord}`), { opacity: 0.14 }, {
        opacity: 1, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: q(`.${styles.beliefText}`)[0], start: "top 80%", end: "bottom 45%", scrub: true },
      });
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} id="belief" className={styles.belief} aria-labelledby="belief-title">
      <div className={ui.shell}>
        <h2 id="belief-title" className={`${ui.label} ${styles.eyebrowLight}`}>What we believe</h2>
        <p className={`${ui.display} ${styles.beliefText}`}>
          {BELIEF.split(" ").map((w, i) => <span key={i} className={styles.beliefWord}>{w} </span>)}
        </p>
      </div>
    </section>
  );
}
