import Link from "next/link";

export default function SiteFooter() {
  const company = process.env.YOUR_COMPANY_NAME || "Nexus";

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              N
            </span>
            <span className="brand-copy">
              <strong>{company}</strong>
              <small>commerce platform</small>
            </span>
          </div>
          <p>
            A production-minded storefront and API built with Next.js, MongoDB,
            Stripe, Cloudinary, and SendGrid.
          </p>
        </div>

        <div className="footer-column">
          <h4>Shop</h4>
          <Link href="/">Home</Link>
          <Link href="/#catalog">Catalog</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/account">Orders</Link>
        </div>

        <div className="footer-column">
          <h4>Developers</h4>
          <Link href="/docs">API reference</Link>
          <Link href="/api/docs">OpenAPI JSON</Link>
          <Link href="/api/health">Health check</Link>
        </div>

        <div className="footer-column">
          <h4>Account</h4>
          <Link href="/login">Log in</Link>
          <Link href="/register">Create account</Link>
          <Link href="/forgot-password">Reset password</Link>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {company}. All rights reserved.</span>
        <span>Built for the Next.js App Router.</span>
      </div>
    </footer>
  );
}
