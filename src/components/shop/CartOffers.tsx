"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useCart } from "@/lib/cart";
import { bagsUntilGift } from "@/lib/cart-offers";
import { useCatalog } from "@/lib/catalog";
import { BOX_OFF, FREE_BAG_CODE, FREE_FROM } from "@/lib/pricing";
import { BOX_SIZE, FLAVOURS, findFlavour, inr } from "@/lib/products";
import styles from "./CartOffers.module.css";

function Offer({ kind, title, progress, detail, complete, action, children }: {
  kind: "shipping" | "gift" | "discount";
  title: string;
  progress: number;
  detail: ReactNode;
  complete: boolean;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className={styles.offer} data-kind={kind} data-complete={complete || undefined}>
      <span className={styles.icon} aria-hidden="true">
        {complete ? "✓" : kind === "discount" ? "%" : <span className={kind === "shipping" ? styles.truck : styles.gift} />}
      </span>
      <div className={styles.copy}>
        <h3>{title}</h3>
        <p>{detail}</p>
      </div>
      {action}
      {children && <div className={styles.controls}>{children}</div>}
      {!complete && <div className={styles.track} aria-hidden="true"><span style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} /></div>}
    </li>
  );
}

export function CartOffers({ merchandise, afterDiscount, codeApplicable, onShop }: {
  merchandise: number;
  afterDiscount: number;
  codeApplicable?: boolean;
  onShop?: () => void;
}) {
  const { lines, coupon, applyCoupon, removeCoupon } = useCart();
  const catalog = useCatalog();
  const [flavour, setFlavour] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const available = FLAVOURS.filter(({ id }) => !catalog || catalog.flavours[id]?.single?.available);
  const giftId = (available.find(({ id }) => id === flavour) ?? available[0])?.id;
  const toShipping = Math.max(0, Math.round((FREE_FROM - afterDiscount) * 100) / 100);
  const toGift = bagsUntilGift(lines);
  const toDiscount = Math.max(0, Math.round((BOX_OFF.min - merchandise) * 100) / 100);
  const gift = coupon?.giftId ? findFlavour(coupon.giftId) : null;
  const discountApplied = coupon?.code === BOX_OFF.code && toDiscount === 0 && codeApplicable !== false;

  async function apply(code: string, giftId?: string) {
    setError(null);
    setBusy(code);
    try {
      setError(await applyCoupon(code, giftId));
    } catch {
      setError("We couldn’t check this offer. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className={styles.panel} aria-label="Bag offers">
      <ul className={styles.offers}>
        <Offer kind="shipping" title="Free standard shipping" progress={afterDiscount / FREE_FROM} complete={toShipping === 0}
          detail={toShipping > 0 ? <>Add <strong>{inr(toShipping)}</strong> more</> : "Unlocked"}
          action={(toShipping > 0 || toGift > 0 || toDiscount > 0) && (
            <Link href="/shop" className={styles.action} onClick={onShop}>Add items</Link>
          )} />
        <Offer kind="gift" title={`Buy ${BOX_SIZE}, get 1 free`} progress={1 - toGift / BOX_SIZE} complete={Boolean(gift)}
          detail={gift ? <><strong>{gift.name}</strong> added free</>
            : toGift > 0 ? <>Add <strong>{toGift}</strong> more single {toGift === 1 ? "bag" : "bags"}</>
            : giftId ? "Choose a flavour" : "Free bag flavours are sold out"}>
          {gift ? <button type="button" className={styles.remove} onClick={removeCoupon}>Remove free bag</button>
            : toGift === 0 && giftId && (
              <div className={styles.actions}>
                <select aria-label="Free bag flavour" value={giftId} onChange={(event) => setFlavour(event.target.value)} disabled={busy !== null}>
                  {available.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
                <button type="button" className={styles.action} disabled={busy !== null} onClick={() => apply(FREE_BAG_CODE, giftId)}>
                  {busy === FREE_BAG_CODE ? "Checking…" : coupon ? "Replace code with free bag" : "Add free bag"}
                </button>
              </div>
            )}
        </Offer>
        <Offer kind="discount" title={`${inr(BOX_OFF.value)} off your order`} progress={merchandise / BOX_OFF.min} complete={discountApplied}
          detail={discountApplied ? `${BOX_OFF.code} applied`
            : toDiscount > 0 ? <>Add <strong>{inr(toDiscount)}</strong> more</>
            : `Use code ${BOX_OFF.code}`}
          action={!discountApplied && toDiscount === 0 && !coupon && (
            <button type="button" className={styles.action} disabled={busy !== null} onClick={() => apply(BOX_OFF.code)}>
              {busy === BOX_OFF.code ? "Checking…" : "Apply"}
            </button>
          )}>
          {!discountApplied && toDiscount === 0 && coupon && (
            <button type="button" className={styles.action} disabled={busy !== null} onClick={() => apply(BOX_OFF.code)}>
              {busy === BOX_OFF.code ? "Checking…" : gift ? `Swap free bag for ${inr(BOX_OFF.value)} off`
                : coupon && coupon.code !== BOX_OFF.code ? `Replace code with ${BOX_OFF.code}` : `Apply ${BOX_OFF.code}`}
            </button>
          )}
        </Offer>
      </ul>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
