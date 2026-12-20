import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "./PageHead";
import { Makhana } from "./Makhana";
import { getCareers, label } from "@/sanity/careers";
import styles from "./careers.module.css";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getCareers();
  return {
    title: page.seoTitle ?? "Careers at Makzo’s",
    description: page.seoDescription ?? page.intro,
  };
}

export default async function CareersPage() {
  const { page, roles } = await getCareers();

  return (
    <>
      <PageHead title={page.heading} lede={page.intro} crumbs={[{ href: "/", label: "Home" }, { label: "Careers" }]} />
      <section className={`${styles.shell} ${styles.openRoles}`} aria-labelledby="open-roles-heading">
        <h2 id="open-roles-heading" className={styles.h}>Open roles</h2>
        {roles.length > 0 ? (
          <ul className={styles.roleList}>
            {roles.map((role) => (
              <li key={role._id}>
                <Link className={styles.roleCard} href={`/careers/${role.slug}`}>
                  <span className={styles.roleTitle}>{role.title}</span>
                  <span className={styles.roleMeta}>{[label(role.employmentType), role.location, role.location.toLowerCase() === label(role.workplace).toLowerCase() ? "" : label(role.workplace), role.experience].filter(Boolean).join(" · ")}</span>
                  <span className={styles.roleSummary}>{role.summary}</span>
                  <span className={styles.roleLink}>View role</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.introCard}>
            <Makhana variant="outline" className={styles.seed} />
            <p>{page.noOpenRolesMessage}</p>
          </div>
        )}
      </section>
    </>
  );
}
