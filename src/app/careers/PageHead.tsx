import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./careers.module.css";

function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className={styles.crumbs}>
        {items.map((c, i) => (
          <li key={c.label}>
            {c.href && i < items.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHead({ title, lede, crumbs, children }: { title: ReactNode; lede?: ReactNode; crumbs?: { href?: string; label: string }[]; children?: ReactNode }) {
  return (
    <header className={`${styles.shell} ${styles.pageHead}`}>
      {crumbs && <Crumbs items={crumbs} />}
      <h1 className={styles.display}>{title}</h1>
      {lede && <p className={styles.lede}>{lede}</p>}
      {children}
    </header>
  );
}
