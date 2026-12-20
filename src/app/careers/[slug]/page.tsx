import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortableText } from "@portabletext/react";
import { PageHead } from "../PageHead";
import { getRole, label } from "@/sanity/careers";
import { ApplicationForm } from "../ApplicationForm";
import styles from "../careers.module.css";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const role = await getRole((await params).slug);
  return role ? { title: `${role.title} — Careers at Makzo’s`, description: role.summary } : {};
}

export default async function RolePage({ params }: Props) {
  const role = await getRole((await params).slug);
  if (!role) notFound();

  const facts = [
    ["Location", role.location.toLowerCase() === label(role.workplace).toLowerCase() ? role.location : `${role.location} · ${label(role.workplace)}`],
    ["Type", label(role.employmentType)],
    ["Experience", role.experience],
    ["Reports to", role.reportsTo],
    ["Working days", role.workingDays],
    ["Start date", role.startDate],
    ["Compensation", role.compensation],
  ].filter((fact): fact is string[] => Boolean(fact[1]));

  return (
    <>
      <PageHead
        title={role.title}
        lede={role.summary}
        crumbs={[{ href: "/", label: "Home" }, { href: "/careers", label: "Careers" }, { label: role.title }]}
      >
        <a href="#apply" className={`${styles.submit} ${styles.heroApply}`}>Apply for this role</a>
      </PageHead>
      <section className={`${styles.shell} ${styles.roleGrid}`}>
        <article className={styles.details} aria-label="Job description">
          <dl className={styles.facts}>
            {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          </dl>
          <h2 className={styles.h}>About the role</h2>
          <div className={styles.prose}><PortableText value={role.description ?? []} /></div>
          {role.jobDescriptionPdf && <a className={styles.textLink} href={role.jobDescriptionPdf} download>Download job description (PDF)</a>}
        </article>
        <aside id="apply" className={styles.application} tabIndex={-1}>
          <ApplicationForm role={role} />
        </aside>
      </section>
    </>
  );
}
