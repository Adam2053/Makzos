"use client";

import Link from "next/link";
import { FLAVOURS, inr } from "@/lib/products";
import { bundleSaving, useCart, useQuote } from "@/lib/cart";
import { deliveryFee, totals } from "@/lib/pricing";
import { Makhana } from "@/components/home/Makhana";
import { Products } from "@/components/home/Products";
import { CouponField, LineList, TotalsTable } from "@/components/shop/Summary";
import { CartOffers } from "@/components/shop/CartOffers";
import { PageHead, Spinner } from "@/components/shop/bits";
import ui from "@/components/home/ui.module.css";
import styles from "./cart.module.css";

export function CartView() {
  const { lines, saving, subtotal, coupon, ready, count, removeCoupon } = useCart();
  const { quote, error } = useQuote();
  const bundleSavings = bundleSaving(lines);
  // Shopify's numbers once they arrive; the bag's own estimate until then.
  const t = quote
    ? { subtotal: quote.subtotal, discount: quote.discount, delivery: deliveryFee("standard", quote.subtotal - quote.discount), total: 0 }
    : totals(subtotal, coupon, "standard");
  if (quote) t.total = t.subtotal - t.discount + t.delivery;
  const codeLapsed = quote && coupon && quote.code && !quote.code.applicable;
  const inBag = new Set(lines.flatMap((l) => (l.kind === "bag" ? [l.id] : l.ids)));
  const others = FLAVOURS.filter((f) => !inBag.has(f.id)).map((f) => f.id);

  if (!ready) return <div className={`${ui.shell} ${styles.loading}`}><Spinner /> Opening your bag</div>;

  if (lines.length === 0) {
    return (
      <>
        <section className={`${ui.shell} ${styles.empty}`}>
          <Makhana variant="outline" className={styles.emptySeed} />
          <h1 className={`${ui.display} ${styles.emptyTitle}`}>Your bag is empty.</h1>
          <p className={ui.lede}>Start with a dish you already know.</p>
          <div className={styles.emptyActions}>
            <Link href="/shop" className={ui.btnPaprika}>Shop the flavours</Link>
            <Link href="/build-a-box" className={ui.btnLine}>Build a box</Link>
          </div>
        </section>
        <Products layout="rail" title="Start here." pill={false} />
      </>
    );
  }

  return (
    <>
      <PageHead title="Your bag." lede={`${count} ${count === 1 ? "item" : "items"}. Change anything before you check out.`} crumbs={[{ href: "/", label: "Home" }, { label: "Bag" }]} />
      <section className={`${ui.shell} ${styles.grid}`}>
        <div className={styles.main}>
          <CartOffers merchandise={t.subtotal - (quote?.giftPrice ?? 0)} afterDiscount={t.subtotal - t.discount} codeApplicable={quote?.code?.applicable} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <LineList lines={lines} editable />
          <Link href="/shop" className={`${ui.link} ${styles.keep}`}>Keep shopping</Link>
        </div>

        <aside className={styles.side} aria-label="Order summary">
          <h2 className={`${ui.display} ${styles.sideTitle}`}>Summary</h2>
          {bundleSavings + saving + t.discount > 0 && (
            <p className={styles.savingsCallout}>You saved <strong>{inr(bundleSavings + saving + t.discount)}</strong> on this bag</p>
          )}
          <TotalsTable saving={saving} bundleSaving={bundleSavings} totals={t} coupon={coupon?.code} estimate />
          {codeLapsed && (
            <p role="status">{coupon.code} no longer applies to this bag. <button type="button" className={ui.link} onClick={removeCoupon}>Remove it</button></p>
          )}
          {!coupon?.giftId && <CouponField />}
          <Link href="/checkout" className={`${ui.btnPaprika} ${styles.go}`}>Check out, {inr(t.total)}</Link>
          <p className={styles.pay}>UPI, cards, net banking or cash on delivery. Delivery is confirmed at checkout.</p>
        </aside>
      </section>
      {others.length > 0 && <Products layout="rail" ids={others} title="Not in your bag yet." pill={false} />}
    </>
  );
}
