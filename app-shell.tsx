"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

interface AppShellProps {
  query: string;
  onQuery: (q: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  children: React.ReactNode;
}

const NAV = [
  { href: "#shop", label: "Shop" },
  { href: "#membership", label: "Membership" },
  { href: "#track", label: "Track order" },
];

export default function AppShell({ query, onQuery, cartCount, onOpenCart, children }: AppShellProps) {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const saved = window.localStorage.getItem("microflex_theme") as Theme | null;
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem("microflex_theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  function cycleTheme() {
    setTheme((t) => (t === "system" ? "dark" : t === "dark" ? "light" : "system"));
  }

  return (
    <div className="shell">
      <a href="#shop" className="skip">Skip to products</a>
      <header className="topbar">
        <div className="topbar-inner">
          <a href="#" className="brand" aria-label="MicroFlex Commerce home">
            <svg viewBox="0 0 32 32" className="brand-mark" aria-hidden="true">
              <rect width="32" height="32" rx="9" />
              <path d="M8 22V10l8 8 8-8v12" />
            </svg>
            <span>MicroFlex</span>
          </a>

          <nav className="nav" aria-label="Primary">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="nav-link">
                {n.label}
              </a>
            ))}
          </nav>

          <div className="topbar-actions">
            <label className="search">
              <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <span className="sr-only">Search products</span>
              <input
                type="search"
                placeholder="Search kettles, lamps…"
                value={query}
                onChange={(e) => onQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="icon-btn"
              onClick={cycleTheme}
              aria-label={`Theme: ${theme}. Switch theme`}
              title={`Theme: ${theme}`}
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                  <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />
                </svg>
              ) : theme === "light" ? (
                <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="13" rx="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
              )}
            </button>
            <button type="button" className="btn btn-primary cart-btn" onClick={onOpenCart} aria-label={`Open bag, ${cartCount} items`}>
              <svg viewBox="0 0 24 24" className="ico" aria-hidden="true">
                <path d="M5 8h14l-1.5 12h-11z" />
                <path d="M9 8a3 3 0 016 0" />
              </svg>
              <span className="cart-label">Bag</span>
              <span className="count">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}