import Image from "next/image";
import Link from "next/link";
import ui from "./ui.module.css";
import styles from "./About.module.css";

/** The brief-approved claims, word for word (guide p.9). Nothing is added to this list without founder review. */
export const CLAIMS = ["No preservatives.", "No artificial colours or flavours.", "No INS-coded additives.", "Made with makhana."];

export function About() {
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      <div className={`${ui.shell} ${styles.grid}`}>
        <Image
          className={styles.photo}
          src="/brand/home-story-table.webp"
          alt="Two people at a table with colourful dishes and a packet of makhana"
          width={1036}
          height={1440}
          sizes="(max-width: 320px) 192px, (max-width: 466px) 60vw, (max-width: 760px) 280px, (max-width: 1600px) 38vw, 600px"
        />
        <div className={styles.copy}>
          <h2 id="about-title" className={`${ui.display} ${styles.title}`}>
            It started with a simple idea
          </h2>
          <p className={ui.lede}>
            We kept finding the same flavours we knew from chips and wafers, this time on makhana. With so many dishes we grew up loving, we wondered if this familiar Indian snack could take inspiration from them, too. That&rsquo;s where Makzo&rsquo;s began.
          </p>
          <Link href="/about" className={`${ui.btnDark} ${styles.cta}`}>Unpack our story</Link>
        </div>
      </div>
    </section>
  );
}
