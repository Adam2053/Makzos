"use client";

import { useState } from "react";
import Image from "next/image";
import ui from "./ui.module.css";
import styles from "./Community.module.css";

const SOCIALS = [
  { name: "Instagram", href: "https://instagram.com/", icon: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" },
  { name: "LinkedIn", href: "https://linkedin.com/", icon: "M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm1.5 7.5V19h3V9.5h-3ZM7 4.75a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM10.5 9.5V19h3v-5c0-1.4.8-2.3 2-2.3s1.8.9 1.8 2.3v5h3v-5.6c0-2.9-1.6-4.2-3.7-4.2-1.4 0-2.5.7-3.1 1.6V9.5h-3Z" },
  { name: "Facebook", href: "https://facebook.com/", icon: "M12 2a10 10 0 0 0-1.56 19.88v-7h-2.54V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v7A10 10 0 0 0 12 2Z" },
];

export function Community() {
  const [city, setCity] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // This confirmation is local until the mailing-list provider is connected.
    setSent(true);
  };

  return (
    <section id="community" className={styles.section} aria-labelledby="community-title">
      <div className={styles.content}>
        <h2 id="community-title" className={styles.title}>Join the <span>crunch.</span></h2>
        <p className={styles.lede}>Launch days and new flavours, by email.<br />Where should we find you?</p>
        {sent ? (
          <p className={styles.done} role="status">You&rsquo;re on the list for {city.trim()}.</p>
        ) : (
          <form className={styles.form} onSubmit={submit}>
            <label className={ui.sr} htmlFor="community-city">Your city</label>
            <input id="community-city" required autoComplete="address-level2" placeholder="Your city" value={city} onChange={(event) => setCity(event.target.value)} />
            <label className={ui.sr} htmlFor="community-email">Email</label>
            <input id="community-email" type="email" required autoComplete="email" placeholder="you@example.com" />
            <button type="submit" className={styles.submit}>Count me in</button>
          </form>
        )}
        <div className={styles.follow}>
          <p>Follow along</p>
          <ul>
            {SOCIALS.map((social) => (
              <li key={social.name}>
                <a href={social.href} target="_blank" rel="noreferrer" aria-label={`Makzo’s on ${social.name}`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={social.icon} /></svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={styles.art} aria-hidden="true">
        <Image src="/brand/crunch/join-radio.webp" alt="" width={716} height={1200} sizes="(max-width: 700px) 38vw, 20vw" className={styles.radio} />
        <Image src="/brand/crunch/join-dancer.webp" alt="" width={1061} height={1200} sizes="(max-width: 700px) 48vw, 27vw" className={styles.dancer} />
      </div>
    </section>
  );
}
