"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BAG_PRICE, BOX_PRICE, BOX_SIZE, FLAVOURS, byId, inr, productHref } from "@/lib/products";
import { bagKey, useCart } from "@/lib/cart";
import { Makhana } from "./Makhana";
import Image from "next/image";
import { floaters, pieces } from "@/lib/ingredients";
import { IngredientArt } from "./Ingredients";
import { Pack } from "@/components/shop/Pack";
import { Checkpoint } from "./Checkpoint";
import ui from "./ui.module.css";
import styles from "./Products.module.css";

type Props = {
  /** "rail" scrolls sideways and keeps the section one row tall; "grid" stacks every flavour down the page. */
  layout?: "rail" | "grid";
  /** Which flavours to show, in order. Defaults to the whole range; pass four ids for an upsell row. */
  ids?: string[];
  /** The heading. Left out, the grid says "Meet the flavours." and the rail leads with the can't-choose nudge instead. */
  title?: string;
  /** Rendered as the page's h1 on the shop page, an h2 everywhere else. */
  as?: "h1" | "h2";
  /** Anything that belongs between the heading and the products: the shop's filters. */
  children?: React.ReactNode;
  /** Fade the grey section out into the white one below it, instead of ending on a hard edge. */
  fade?: boolean;
  /** The page already has a banner saying it: keep the heading for screen readers only. */
  quietHead?: boolean;
  /**
   * The bag pill pinned to the bottom of the screen. Off on the bag page itself; "wide" keeps it
   * off phones, for pages that already pin their own bar there (the product page's dock).
   */
  pill?: boolean | "wide";
};

/**
 * Ordering the way people already order food: tap Add to cart and it's in your bag, and the
 * button becomes a stepper for that flavour's count in the bag. Buy now sits under it and goes
 * straight to checkout. Once something is in the bag, a slim pill pinned to the bottom of the
 * screen shows what it holds and takes you to it. The stepper is the feedback; the pill only
 * slides up once and then stays put.
 */
export function Products({ layout = "grid", ids, title, as: Heading = "h2", children, fade, quietHead, pill = true }: Props) {
  const { lines, bags, count, subtotal, addBag, setQty } = useCart();
  /** "Go to bag" stops at the checkpoint first, which shows the offers, then opens the bag. */
  const [checkpoint, setCheckpoint] = useState(false);
  const router = useRouter();
  const list = useRef<HTMLUListElement>(null);
  const flavours = ids ? ids.map(byId) : FLAVOURS;
  const rail = layout === "rail";
  /*
   * Touch screens can't hover, so a tap opens a card and a second tap closes it again; opening one
   * closes the others. A tap anywhere on the card but its buttons does it, and the picture and the
   * name never leave the page there: only Buy now goes on, to the flavour's page. Mouse and keyboard keep hover and focus as before.
   */
  const [touch, setTouch] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const q = window.matchMedia("(hover: none)");
    const sync = () => { setTouch(q.matches); if (!q.matches) setOpen(null); };
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  const tap = (id: string) => (e: React.MouseEvent) => {
    if (!touch) return;
    e.preventDefault();
    setOpen((o) => (o === id ? null : id));
  };

  const pillOn = pill !== false && count > 0;
  // The pinned pill would sit over the last lines of the footer; this gives the footer room for it.
  useEffect(() => {
    if (!pillOn) return;
    document.documentElement.setAttribute("data-bag-pill", "");
    return () => document.documentElement.removeAttribute("data-bag-pill");
  }, [pillOn]);

  const inBag = (id: string) => lines.find((l) => l.key === bagKey(id))?.qty ?? 0;
  const loose = bags % BOX_SIZE;
  const toBox = loose === 0 ? 0 : BOX_SIZE - loose;

  const change = (id: string, d: number) => {
    const n = inBag(id);
    if (n === 0 && d > 0) addBag(id, null, { quiet: true });
    else setQty(`bag-${id}`, n + d);
  };

  /** Already in the bag: checkout as it is. Otherwise one bag goes in first. */
  const buyNow = (id: string) => {
    if (touch) return router.push(productHref(id));
    if (inBag(id) === 0) addBag(id, null, { quiet: true });
    router.push("/checkout");
  };

  /** A nudge, not a product: last in the grid, after the range. The rail's intro column does this job there. */
  const note = (
    <li className={styles.note}>
      <Makhana variant="outline" className={styles.noteSeed} />
      <p>Can&rsquo;t choose? Pick four different ones and find your favourite.</p>
      <Link href="/build-a-box" className={ui.btnPaprika}>Build a box</Link>
    </li>
  );

  /** The arrows move the rail by most of what's on screen; scroll-snap settles it on a card. */
  const slide = (dir: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: smooth ? "smooth" : "auto" });
  };

  const lede = <>{inr(BAG_PRICE)} a bag. Every four you pick count as a box, {inr(BOX_PRICE)}.</>;

  /*
   * The card: at rest it's only the pack, big. On hover (or keyboard focus) the pack glides up
   * past the card's top edge, the flavour's ingredient and a makhana drift in beside it, and
   * the name, price and the two calls rise from the bottom. On a touch screen the card in front
   * of you opens the same way. Once it's in the bag the bottom half simply stays up.
   */
  const cards = flavours.map((f) => {
    const n = inBag(f.id);
    // A card with its own hover shot turns into it, and makhana burst from its mouth and float;
    // the others get the floating ingredients.
    const bits = f.hover ? floaters(f.id) : pieces(f.id);
    return (
      <li key={f.id} className={styles.item} data-in={n > 0 || undefined} data-swap={f.hover ? "" : undefined}
        data-tap={touch || undefined} data-active={(touch && open === f.id) || undefined}
        onClick={(e) => { if (!(e.target as HTMLElement).closest("a, button")) tap(f.id)(e); }}
        style={f.hover ? ({ "--ss": f.hover.scale, "--sl": f.hover.lift === undefined ? undefined : `${f.hover.lift}%`, "--st": f.hover.tilt === undefined ? undefined : `${f.hover.tilt}deg`, "--sr": f.hover.lean === undefined ? undefined : `${f.hover.lean}deg`, "--sw": `${f.hover.w}cqw`, "--sx": `${f.hover.dx}cqw`, "--sy": `${f.hover.dy}cqw` } as React.CSSProperties) : undefined}>
        {/* The picture links too, but only the name is announced and tabbed to. */}
        <Link href={productHref(f.id)} className={styles.shot} tabIndex={-1} aria-hidden="true" onClick={tap(f.id)}>
          <span className={styles.stagePack}>
            {/* Over the pack's edges: the flavour's ingredient and a makhana, drifting in when the card opens; or, round a hover shot, makhana bursting from its mouth. */}
            {bits.map((b, i) => (
              <span key={i} className={styles.pop} data-at={i} data-burst={b.burst ? (b.burst.inner ? "inner" : "") : undefined}
                style={{ "--x": `${b.x}cqw`, "--y": `${b.y}cqw`, "--w": `${b.w}cqw`, "--r": `${b.r}deg`, "--i": i,
                  ...(b.burst && { "--x0": `${b.burst.x0}cqw`, "--y0": `${b.burst.y0}cqw`, "--fd": `${b.burst.d}s`, "--fl": `${b.burst.delay}s`, "--fx": `${b.burst.fx}cqw`, "--fy": `${b.burst.fy}cqw`, "--fs": `${b.burst.spin}deg` }) } as React.CSSProperties}>
                {b.kind === "photo"
                  ? <Image src={b.src} alt="" width={b.width} height={b.height} sizes="240px" draggable={false} />
                  : <IngredientArt kind={b.art} />}
              </span>
            ))}
            <Pack id={f.id} sizes="(max-width: 700px) 60vw, 240px" className={styles.pack} alt="" />
            {/* Feastables-style: on hover the pack fades into its hover shot, same size, same spot. */}
            {/* The shot's front panel again, over the makhana, so they come up out of the mouth from behind the lip. */}
            {f.hover && [styles.swap, `${styles.swap} ${styles.front}`].map((cls) => (
              <span key={cls} className={cls}>
                <Image src={f.hover!.src} alt="" width={f.hover!.width} height={f.hover!.height} sizes="(max-width: 700px) 70vw, 320px" draggable={false} />
              </span>
            ))}
            <span className={styles.floor} />
          </span>
        </Link>
        <div className={styles.panel}>
          <div className={styles.meta}>
            <h3 className={`${ui.label} ${styles.name}`}><Link href={productHref(f.id)} onClick={tap(f.id)}>{f.name}</Link></h3>
            <span className={styles.price}>{inr(BAG_PRICE)}</span>
          </div>
          {/* Two calls, one above the other: keep shopping, or go now. */}
          <div className={styles.actions}>
            {n === 0 ? (
              <button type="button" className={styles.addBtn} aria-label={`Add ${f.name} to cart`} onClick={() => change(f.id, 1)}>
                Add to cart
              </button>
            ) : (
              <span className={styles.stepper} role="group" aria-label={`${f.name} in your bag`}>
                <button type="button" onClick={() => change(f.id, -1)} aria-label={`One fewer ${f.name}`}>−</button>
                <output aria-live="polite">{n} in bag</output>
                <button type="button" onClick={() => change(f.id, 1)} aria-label={`One more ${f.name}`}>+</button>
              </span>
            )}
            <button type="button" className={styles.nowBtn} aria-label={`Buy ${f.name} now`} onClick={() => buyNow(f.id)}>
              Buy now
            </button>
          </div>
        </div>
      </li>
    );
  });

  return (
    <section id="shop" className={styles.section} data-layout={layout} data-fade={fade || undefined} data-quiet={quietHead || undefined} aria-labelledby="shop-title">
      {rail ? (
        /*
         * The rail: words on the left, cards running off the right of the screen.
         * On a phone the words sit on top as a heading and the cards scroll underneath.
         */
        <div className={styles.split}>
          <header className={styles.intro}>
            {title ? (
              <>
                <Heading id="shop-title" className={`${ui.display} ${styles.title}`}>{title}</Heading>
                <p className={`${ui.lede} ${styles.lede}`}>{lede}</p>
              </>
            ) : (
              /* No heading given: the seed and the nudge lead the section, as its heading. */
              <>
                <Makhana variant="outline" className={styles.noteSeed} />
                <Heading id="shop-title" className={styles.nudge}>Can&rsquo;t choose? Pick four different ones and find your favourite.</Heading>
              </>
            )}
            {children}
            <div className={styles.introFoot}>
              <Link href="/shop" className={ui.btnDark}>Shop all</Link>
              <div className={styles.arrows}>
                <button type="button" onClick={() => slide(-1)} aria-label="Earlier flavours">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <button type="button" onClick={() => slide(1)} aria-label="More flavours">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            </div>
          </header>
          <ul ref={list} className={styles.rail} tabIndex={0} aria-label="Flavours, scroll sideways for more">
            {cards}
          </ul>
        </div>
      ) : (
        <div className={ui.shell}>
          <header className={quietHead ? ui.sr : styles.head}>
            <Heading id="shop-title" className={`${ui.display} ${styles.title}`}>{title ?? "Meet the flavours."}</Heading>
            <p className={`${ui.lede} ${styles.lede}`}>{lede}</p>
          </header>
          {children}
          <ul ref={list} className={styles.grid}>
            {cards}
            {note}
          </ul>
        </div>
      )}

      {pill !== false && (
        <div className={styles.bar} data-on={pillOn || undefined} data-wide={pill === "wide" || undefined} aria-hidden={!pillOn}>
          <p className={styles.barText} aria-live="polite">
            <strong>{count} {count === 1 ? "item" : "items"} · {inr(subtotal)}</strong>
            <span>{toBox > 0 ? `Add ${toBox} more for box price` : "Every four priced as a box"}</span>
          </p>
          <button type="button" className={`${ui.btnPaprika} ${styles.barBtn}`} onClick={() => setCheckpoint(true)} tabIndex={pillOn ? undefined : -1}>
            Go to bag
          </button>
        </div>
      )}
      {checkpoint && <Checkpoint onClose={() => setCheckpoint(false)} />}
    </section>
  );
}
