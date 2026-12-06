"use client";

import { useEffect, useMemo, useState } from "react";
import AppShell from "../components/app-shell";
import ProductArt from "../components/product-art";
import {
  CATEGORIES,
  FREE_SHIPPING_THRESHOLD,
  PRODUCTS,
  SAMPLE_ORDERS,
  SHIPPING_FEE,
  TIERS,
  formatBdt,
} from "../lib/data.ts";
import type { CartLine, CategoryId, SampleOrder } from "../lib/types";

const CART_KEY = "microflex_preview_cart_v1";
const BD_PHONE = /^(?:\+?880|0)1[3-9]\d{8}$/;

type CheckoutState = "idle" | "submitting" | "success" | "error";
type TrackState = "idle" | "loading" | "found" | "error";

export default function StorefrontHome() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId>("all");
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [checkout, setCheckout] = useState<CheckoutState>("idle");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", area: "" });

  const [trackForm, setTrackForm] = useState({ number: "", email: "" });
  const [trackState, setTrackState] = useState<TrackState>("idle");
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<SampleOrder | null>(null);

  // Hydrate cart after mount to avoid SSR/client mismatch
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      /* ignore corrupt storage */
    }
    const t = window.setTimeout(() => setCatalogLoading(false), 650);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* storage unavailable */
    }
  }, [cart]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.blurb.toLowerCase().includes(q))
    );
  }, [query, category]);

  const cartItems = cart
    .map((line) => ({ line, product: PRODUCTS.find((p) => p.id === line.productId) }))
    .filter((x): x is { line: CartLine; product: (typeof PRODUCTS)[number] } => Boolean(x.product));

  const cartCount = cart.reduce((s, l) => s + l.qty, 0);
  const subtotal = cartItems.reduce((s, { line, product }) => s + product.priceMinor * line.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const toFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  function addToCart(productId: string) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === productId);
      if (existing) {
        if (existing.qty >= product.stock) {
          setToast(`Only ${product.stock} ${product.name} in stock.`);
          return prev;
        }
        return prev.map((l) => (l.productId === productId ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { productId, qty: 1 }];
    });
    setCheckout("idle");
    setToast(`Added ${product.name} to your bag.`);
  }

  function setQty(productId: string, qty: number) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    if (qty <= 0) {
      setCart((prev) => prev.filter((l) => l.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, qty: Math.min(qty, product.stock) } : l))
    );
  }

  function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    if (form.name.trim().length < 2) return setCheckoutError("Enter the recipient's full name.");
    if (!BD_PHONE.test(form.phone.replace(/[\s-]/g, "")))
      return setCheckoutError("Enter a valid Bangladesh mobile number, e.g. 01711-000000.");
    if (form.area.trim().length < 3) return setCheckoutError("Enter a delivery area or address.");
    const overStock = cartItems.find(({ line, product }) => line.qty > product.stock);
    if (overStock) {
      setCheckout("error");
      return setCheckoutError(`${overStock.product.name} exceeds available stock.`);
    }
    setCheckout("submitting");
    window.setTimeout(() => {
      const ref = `MF-${String(Date.now()).slice(-6)}`;
      setOrderRef(ref);
      setCheckout("success");
      setCart([]);
      setForm({ name: "", phone: "", area: "" });
    }, 900);
  }

  function submitTrack(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTrackResult(null);
    const num = trackForm.number.trim().toUpperCase();
    if (!/^MF-\d{6}$/.test(num)) {
      setTrackState("error");
      return setTrackError("Order numbers look like MF-240518.");
    }
    if (!/^\S+@\S+\.\S+$/.test(trackForm.email.trim())) {
      setTrackState("error");
      return setTrackError("Enter the email used at checkout.");
    }
    setTrackState("loading");
    window.setTimeout(() => {
      const match = SAMPLE_ORDERS.find(
        (o) => o.number === num && o.email.toLowerCase() === trackForm.email.trim().toLowerCase()
      );
      if (match) {
        setTrackResult(match);
        setTrackState("found");
      } else {
        setTrackState("error");
        setTrackError("No order matches that number and email. Check both and try again.");
      }
    }, 700);
  }

  return (
    <AppShell
      query={query}
      onQuery={setQuery}
      cartCount={cartCount}
      onOpenCart={() => setCartOpen(true)}
    >
      {/* ------------------------------------------------------------ HERO */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow">Dhaka · Chattogram · Sylhet — delivered this week</span>
          <h1 id="hero-title" className="display">
            Everyday essentials,
            <br />
            <span className="accent-text">members first.</span>
          </h1>
          <p className="lead">
            Curated kitchen, home and tech pieces with transparent pricing in taka, cash on
            delivery, and loyalty points on every qualifying order.
          </p>
          <div className="row gap-sm wrap">
            <a href="#shop" className="btn btn-primary">
              Shop the catalog
              <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
            <a href="#track" className="btn btn-outline">
              Track an order
            </a>
          </div>
          <ul className="stat-row" aria-label="Store highlights">
            <li className="stat">
              <strong>64</strong>
              <span>districts served</span>
            </li>
            <li className="stat">
              <strong>৳5,000</strong>
              <span>free delivery from</span>
            </li>
            <li className="stat">
              <strong>1 pt</strong>
              <span>per ৳100 spent</span>
            </li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 420 340">
            <defs>
              <linearGradient id="heroBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--primary)" stopOpacity="0.18" />
                <stop offset="1" stopColor="var(--primary)" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <rect x="10" y="10" width="400" height="320" rx="28" fill="url(#heroBg)" />
            <circle cx="320" cy="90" r="44" fill="var(--primary)" opacity="0.22" />
            <rect x="60" y="150" width="130" height="140" rx="16" fill="var(--surface)" stroke="var(--border-strong)" />
            <rect x="80" y="120" width="90" height="40" rx="10" fill="var(--primary)" opacity="0.85" />
            <rect x="215" y="190" width="150" height="100" rx="16" fill="var(--surface)" stroke="var(--border-strong)" />
            <circle cx="290" cy="240" r="26" fill="var(--primary)" opacity="0.7" />
            <path d="M40 300h340" stroke="var(--border-strong)" strokeWidth="3" strokeLinecap="round" />
            <g fill="var(--text)" opacity="0.7">
              <rect x="82" y="180" width="86" height="8" rx="4" />
              <rect x="82" y="198" width="60" height="8" rx="4" />
            </g>
          </svg>
        </div>
      </section>

      {/* ------------------------------------------------------------ SHOP */}
      <section id="shop" className="section" aria-labelledby="shop-title">
        <div className="section-head">
          <div>
            <h2 id="shop-title" className="h2">Shop the catalog</h2>
            <p className="muted">
              {catalogLoading
                ? "Loading live stock…"
                : `${filtered.length} of ${PRODUCTS.length} products${query ? ` matching “${query}”` : ""}`}
            </p>
          </div>
          <div className="segmented" role="tablist" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={category === c.id}
                className={category === c.id ? "seg active" : "seg"}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {catalogLoading ? (
          <div className="product-grid" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card product skeleton-card">
                <div className="skeleton art-skel" />
                <div className="skeleton line w70" />
                <div className="skeleton line w40" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="28" cy="28" r="16" />
              <path d="M40 40l12 12" />
            </svg>
            <h3>No products match</h3>
            <p className="muted">Try a broader search or another category.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setQuery("");
                setCategory("all");
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {filtered.map((p) => {
              const inCart = cart.find((l) => l.productId === p.id)?.qty ?? 0;
              const soldOut = p.stock <= 0;
              return (
                <article key={p.id} className="card product">
                  <div className="art-wrap">
                    <ProductArt glyph={p.glyph} hue={p.hue} label={p.name} />
                    {p.badge ? <span className="pill pill-accent floating">{p.badge}</span> : null}
                  </div>
                  <div className="product-body">
                    <h3 className="h3">{p.name}</h3>
                    <p className="muted small">{p.blurb}</p>
                    <div className="row between center">
                      <div className="price">
                        <strong>{formatBdt(p.priceMinor)}</strong>
                        {p.compareAtMinor ? <s>{formatBdt(p.compareAtMinor)}</s> : null}
                      </div>
                      <span className="small muted">
                        ★ {p.rating.toFixed(1)} · {p.reviews}
                      </span>
                    </div>
                    <div className="row between center">
                      {soldOut ? (
                        <span className="pill pill-danger">Out of stock</span>
                      ) : p.stock <= 5 ? (
                        <span className="pill pill-warn">Only {p.stock} left</span>
                      ) : (
                        <span className="pill pill-ok">In stock</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={soldOut}
                        onClick={() => addToCart(p.id)}
                      >
                        {inCart > 0 ? `In bag (${inCart})` : "Add to bag"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------ MEMBERSHIP */}
      <section id="membership" className="section" aria-labelledby="mem-title">
        <div className="section-head">
          <div>
            <h2 id="mem-title" className="h2">Membership that grows with you</h2>
            <p className="muted">Free to join. Tiers unlock automatically from qualifying orders.</p>
          </div>
          <div className="row gap-sm wrap">
            <span className="pill pill-ok">Phase A · Membership live</span>
            <span className="pill pill-muted">BNPL disabled</span>
          </div>
        </div>
        <div className="tier-grid">
          {TIERS.map((t, i) => (
            <div key={t.code} className={i === 1 ? "card tier featured" : "card tier"}>
              <div className="row between center">
                <h3 className="h3">{t.name}</h3>
                <span className="pill pill-accent">{t.multiplier} points</span>
              </div>
              <p className="muted small">
                {t.minSpendMinor === 0 ? "Join instantly" : `From ${formatBdt(t.minSpendMinor)} in qualifying orders`}
              </p>
              <ul className="perks">
                {t.perks.map((perk) => (
                  <li key={perk}>
                    <svg viewBox="0 0 24 24" className="ico ok" aria-hidden="true">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                    {perk}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="fine">
          Buy-now-pay-later stays off until regulatory review and a licensed financing partner are in
          place. Membership fees are never treated as deposits or credit.
        </p>
      </section>

      {/* ----------------------------------------------------------- TRACK */}
      <section id="track" className="section" aria-labelledby="track-title">
        <div className="track-grid">
          <div className="card pad">
            <h2 id="track-title" className="h2">Track your order</h2>
            <p className="muted small">
              Try <code>MF-240518</code> with <code>nadia@example.com</code>.
            </p>
            <form className="stack" onSubmit={submitTrack} noValidate>
              <label className="field">
                <span>Order number</span>
                <input
                  className="input"
                  placeholder="MF-240518"
                  value={trackForm.number}
                  onChange={(e) => setTrackForm({ ...trackForm, number: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Checkout email</span>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={trackForm.email}
                  onChange={(e) => setTrackForm({ ...trackForm, email: e.target.value })}
                />
              </label>
              {trackError ? (
                <p className="alert alert-error" role="alert">{trackError}</p>
              ) : null}
              <button type="submit" className="btn btn-primary" disabled={trackState === "loading"}>
                {trackState === "loading" ? "Looking up…" : "Track shipment"}
              </button>
            </form>
          </div>

          <div className="card pad" aria-live="polite">
            {trackResult ? (
              <>
                <div className="row between center">
                  <h3 className="h3">{trackResult.number}</h3>
                  <span className="pill pill-accent">{trackResult.status}</span>
                </div>
                <ol className="timeline">
                  {trackResult.events.map((ev) => (
                    <li key={ev.status} className={ev.done ? "done" : ""}>
                      <strong>{ev.status}</strong>
                      <span className="muted small">
                        {ev.location} · {ev.at}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="empty compact">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <rect x="8" y="20" width="32" height="24" rx="4" />
                  <path d="M40 28h10l6 8v8H40z" />
                  <circle cx="18" cy="48" r="4" />
                  <circle cx="48" cy="48" r="4" />
                </svg>
                <h3>Shipment milestones appear here</h3>
                <p className="muted small">Only order status and courier events are shown — no personal details.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>© MicroFlex Commerce · Prices in BDT, displayed in Asia/Dhaka time</span>
        <span className="muted">Preview build — connect NEXT_PUBLIC_API_BASE_URL for live data</span>
      </footer>

      {/* ------------------------------------------------------------ CART */}
      {cartOpen ? <div className="overlay" onClick={() => setCartOpen(false)} aria-hidden="true" /> : null}
      <aside className={cartOpen ? "drawer open" : "drawer"} aria-label="Shopping bag" aria-hidden={!cartOpen}>
        <div className="row between center drawer-head">
          <h2 className="h3">Your bag ({cartCount})</h2>
          <button type="button" className="icon-btn" aria-label="Close bag" onClick={() => setCartOpen(false)}>
            <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {checkout === "success" ? (
          <div className="empty compact">
            <svg viewBox="0 0 64 64" aria-hidden="true" className="ok-ico">
              <circle cx="32" cy="32" r="22" />
              <path d="M22 33l7 7 14-15" />
            </svg>
            <h3>Order {orderRef} saved</h3>
            <p className="muted small">
              Preview mode: this order is stored locally only. With the backend connected, totals are
              re-calculated server-side and a real cash-on-delivery order is created.
            </p>
            <button type="button" className="btn btn-outline" onClick={() => { setCheckout("idle"); setCartOpen(false); }}>
              Continue shopping
            </button>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="empty compact">
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path d="M14 22h36l-4 30H18z" />
              <path d="M24 22a8 8 0 0116 0" />
            </svg>
            <h3>Your bag is empty</h3>
            <p className="muted small">Add a few essentials to get started.</p>
            <button type="button" className="btn btn-primary" onClick={() => setCartOpen(false)}>
              Browse products
            </button>
          </div>
        ) : (
          <div className="drawer-body">
            <ul className="lines">
              {cartItems.map(({ line, product }) => (
                <li key={product.id} className="line">
                  <div className="thumb">
                    <ProductArt glyph={product.glyph} hue={product.hue} label={product.name} />
                  </div>
                  <div className="line-info">
                    <strong className="small">{product.name}</strong>
                    <span className="muted small">{formatBdt(product.priceMinor)} each</span>
                    <div className="qty">
                      <button type="button" aria-label={`Decrease ${product.name}`} onClick={() => setQty(product.id, line.qty - 1)}>−</button>
                      <span aria-live="polite">{line.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        disabled={line.qty >= product.stock}
                        onClick={() => setQty(product.id, line.qty + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="line-end">
                    <strong className="small">{formatBdt(product.priceMinor * line.qty)}</strong>
                    <button type="button" className="link-btn" onClick={() => setQty(product.id, 0)}>
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="summary">
              {toFree > 0 ? (
                <div className="progress-wrap">
                  <span className="small">Add {formatBdt(toFree)} for free delivery</span>
                  <div className="progress"><span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
                </div>
              ) : (
                <span className="pill pill-ok">Free delivery unlocked</span>
              )}
              <div className="row between"><span className="muted">Subtotal</span><span>{formatBdt(subtotal)}</span></div>
              <div className="row between"><span className="muted">Delivery</span><span>{shipping === 0 ? "Free" : formatBdt(shipping)}</span></div>
              <div className="row between total"><span>Total</span><span>{formatBdt(total)}</span></div>
            </div>

            <form className="stack" onSubmit={submitCheckout} noValidate>
              <h3 className="h3">Cash on delivery</h3>
              <label className="field">
                <span>Recipient name</span>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span>Mobile number</span>
                <input className="input" inputMode="tel" placeholder="01711-000000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <label className="field">
                <span>Delivery area</span>
                <input className="input" placeholder="House 12, Road 4, Dhanmondi" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
              </label>
              {checkoutError ? <p className="alert alert-error" role="alert">{checkoutError}</p> : null}
              <button type="submit" className="btn btn-primary block" disabled={checkout === "submitting"}>
                {checkout === "submitting" ? "Placing order…" : `Place order · ${formatBdt(total)}`}
              </button>
            </form>
          </div>
        )}
      </aside>

      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </AppShell>
  );
}