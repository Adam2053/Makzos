"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import ui from "./ui.module.css";
import styles from "./Community.module.css";

/** Launch order from the guide (p.5). No dates are promised, because none are confirmed. */
const CITIES = [
  { id: "hyderabad", name: "Hyderabad", answer: "Hyderabad is first. You'll hear the day we start delivering." },
  { id: "bengaluru", name: "Bengaluru", answer: "Bengaluru is next, straight after Hyderabad. We'll email you when it's your turn." },
  { id: "elsewhere", name: "Somewhere else", answer: "Not yet. Tell us where you are and we'll count you in for the next city." },
];

/** Replace with the brand's own accounts before launch. */
const INSTAGRAM = "https://instagram.com/";
const SOCIALS = [
  { name: "Instagram", href: INSTAGRAM, icon: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" },
  { name: "LinkedIn", href: "https://linkedin.com/", icon: "M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1.5 7.5V19h3V9.5h-3ZM7 4.75a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM10.5 9.5V19h3v-5c0-1.4.8-2.3 2-2.3s1.8.9 1.8 2.3v5h3v-5.6c0-2.9-1.6-4.2-3.7-4.2-1.4 0-2.5.7-3.1 1.6V9.5h-3Z" },
  { name: "Facebook", href: "https://facebook.com/", icon: "M12 2a10 10 0 0 0-1.56 19.88v-7h-2.54V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v7A10 10 0 0 0 12 2Z" },
];
/** Phones get the design's simpler form: a city field instead of the city buttons, and the hopscotch. */
const PHONE = "(max-width: 700px)";

/**
 * The two Join the crunch designs: the boombox and the dancer flanking the form, or the kid
 * hopping the hopscotch towards a makhana. Visits alternate between them.
 */
type Scene = "duo" | "hopscotch";
const SCENE_KEY = "makzos:crunch-scene";
/** Chosen once per page load, so a second run of the effect (Strict Mode, remounts) can't flip it back. */
let chosenScene: Scene | null = null;

function pickScene(): Scene {
  try {
    const next: Scene = localStorage.getItem(SCENE_KEY) === "duo" ? "hopscotch" : "duo";
    localStorage.setItem(SCENE_KEY, next);
    return next;
  } catch {
    return Math.random() < 0.5 ? "duo" : "hopscotch";
  }
}

/** The last ask: join the list for launch news and new flavours, and say where you are. */
export function Community() {
  const [city, setCity] = useState(CITIES[0]);
  const [sent, setSent] = useState(false);
  const [scene, setScene] = useState<Scene>("duo");
  const [phone, setPhone] = useState(false);
  const [typed, setTyped] = useState("");

  // The section is the last thing on the page, so the swap happens long before anyone scrolls to it.
  useEffect(() => {
    chosenScene ??= pickScene();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the stored choice only exists in the browser
    setScene(chosenScene);
    const q = window.matchMedia(PHONE);
    const sync = () => setPhone(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  // The phone design always shows the hopscotch.
  const shown: Scene = phone ? "hopscotch" : scene;
  const where = phone ? typed.trim() || "your city" : city.id === "elsewhere" ? "the next city" : city.name;

  // Not wired to a mailing list yet: connect the submit to the real provider before launch.
  const submit = (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); setSent(true); };

  return (
    <section id="community" className={styles.section} data-scene={shown} aria-labelledby="community-title">
      <div className={`${ui.shell} ${styles.inner}`}>
        <h2 id="community-title" className={`${ui.display} ${styles.title}`}>Join the <span>crunch.</span></h2>
        <p className={styles.lede}>Launch days and new flavours, by email. Where should we find you?</p>
        {!phone && (
          <>
            <div className={styles.cities} role="group" aria-label="Your city">
              {CITIES.map((c) => (
                <button key={c.id} type="button" className={styles.city} aria-pressed={c.id === city.id} onClick={() => { setCity(c); setSent(false); }}>
                  {c.name}
                </button>
              ))}
            </div>
            <p className={styles.answer} aria-live="polite">{city.answer}</p>
          </>
        )}
        {sent ? (
          <p className={styles.done} role="status">You&rsquo;re on the list for {where}.</p>
        ) : (
          <form className={styles.form} onSubmit={submit}>
            {/* On a phone the city comes first, as a field of its own. */}
            {(phone || city.id === "elsewhere") && (
              <>
                <label className={ui.sr} htmlFor="community-city">Your city</label>
                <input id="community-city" className={styles.cityField} required placeholder="Your city" autoComplete="address-level2"
                  value={typed} onChange={(e) => setTyped(e.target.value)} />
              </>
            )}
            <label className={ui.sr} htmlFor="community-email">Email</label>
            <input id="community-email" type="email" required autoComplete="email" placeholder="you@example.com" />
            <button type="submit" className={`${ui.btn} ${styles.submit}`}>Count me in</button>
          </form>
        )}
        {phone ? (
          <div className={styles.follow}>
            <p>Follow along</p>
            <ul>
              {SOCIALS.map((s) => (
                <li key={s.name}>
                  <a href={s.href} target="_blank" rel="noreferrer" aria-label={`Makzo’s on ${s.name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.icon} /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className={styles.social}>Or follow along on <a href={INSTAGRAM} className={styles.insta} target="_blank" rel="noreferrer">Instagram</a></p>
        )}
      </div>
      {shown === "duo" ? (
        <div className={styles.duo} aria-hidden="true">
          <Image src="/brand/crunch/crunch-boombox.webp" alt="" width={654} height={1200} sizes="(max-width: 1099px) 30vw, 22vw" className={styles.boombox} />
          <Image src="/brand/crunch/crunch-dancer.webp" alt="" width={892} height={1000} sizes="(max-width: 1099px) 40vw, 26vw" className={styles.dancer} />
        </div>
      ) : (
        <div className={styles.hop} aria-hidden="true">
          {/* Phones get a recut with the kid at full size and the trail squeezed in after them (scripts/prep-crunch-phone.mjs). */}
          <picture>
            <source media={PHONE} srcSet="/brand/crunch/crunch-hopscotch-phone.webp" width={1418} height={891} />
            <Image src="/brand/crunch/crunch-hopscotch.webp" alt="" width={2400} height={891} sizes="100vw" className={styles.hopArt} />
          </picture>
        </div>
      )}
    </section>
  );
}
