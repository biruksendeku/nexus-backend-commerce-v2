"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "./session-provider.jsx";
import {
  BookIcon,
  CartIcon,
  CloseIcon,
  LogoutIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
} from "./icons.jsx";

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, cartCount, logout } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("nexus-theme");
    const initialTheme = savedTheme === "dark" ? "dark" : "light";

    document.documentElement.dataset.theme = initialTheme;
    setTheme(initialTheme);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("nexus-theme", nextTheme);
    setTheme(nextTheme);
  }

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="Nexus home">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span className="brand-copy">
            <strong>Nexus</strong>
            <small>commerce</small>
          </span>
        </Link>

        <nav className={`site-nav ${menuOpen ? "is-open" : ""}`}>
          <Link href="/" className="nav-link">
            Home
          </Link>
          <Link href="/#catalog" className="nav-link">
            Shop
          </Link>
          <Link href="/docs" className="nav-link">
            <BookIcon size={16} />
            API docs
          </Link>
          {user?.userRole === "admin" ? (
            <Link href="/admin" className="nav-link">
              Admin
            </Link>
          ) : null}

          <div className="mobile-nav-actions">
            {user ? (
              <>
                <Link href="/cart" className="nav-link">
                  Cart {cartCount > 0 ? `(${cartCount})` : ""}
                </Link>
                <Link href="/account" className="nav-link">
                  Account
                </Link>
                <button
                  type="button"
                  className="nav-link nav-button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="nav-link">
                  Log in
                </Link>
                <Link href="/register" className="nav-link">
                  Create account
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>

          {!loading && user ? (
            <>
              <Link
                href="/cart"
                className="icon-button cart-button"
                aria-label={`Cart with ${cartCount} items`}
              >
                <CartIcon size={19} />
                {cartCount > 0 ? (
                  <span className="cart-count">{cartCount > 99 ? "99+" : cartCount}</span>
                ) : null}
              </Link>

              <Link href="/account" className="account-chip" aria-label="Your account">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="avatar avatar-sm" />
                ) : (
                  <span className="avatar avatar-sm avatar-fallback">{initial}</span>
                )}
                <span className="account-chip-name">
                  {user.name?.split(" ")[0] || "Account"}
                </span>
              </Link>

              <button
                type="button"
                className="icon-button desktop-only"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Log out"
                title="Log out"
              >
                <LogoutIcon size={18} />
              </button>
            </>
          ) : null}

          {!loading && !user ? (
            <div className="guest-actions">
              <Link href="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </div>
          ) : null}

          <button
            type="button"
            className="icon-button menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <CloseIcon size={21} /> : <MenuIcon size={21} />}
          </button>
        </div>
      </div>
    </header>
  );
}
