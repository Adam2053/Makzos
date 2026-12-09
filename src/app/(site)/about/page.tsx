import type { Metadata } from "next";
import { Belief } from "./Story";
import { Conveyor } from "./Conveyor";
import { NameBuild } from "./NameBuild";
import { Purpose } from "./Purpose";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "Our story — Makzo's",
  description: "What Makzo's believes, what the name means, and what we're here for.",
};

/**
 * Our story in one flow: the line (dish in, bag out), what we believe, what the name means,
 * and what we're here for. The shared site footer follows the purpose section.
 */
export default function AboutPage() {
  return (
    <>
      {/* The opening: the line itself, dish in, bag out. */}
      <Conveyor />
      <Belief />

      <section className={styles.name} aria-labelledby="name-title">
        <NameBuild />
      </section>

      {/* Vision, mission and promise, dealt as a hand of cards. */}
      <Purpose />
    </>
  );
}
