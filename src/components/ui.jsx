"use client";

import Link from "next/link";

import { ArrowRightIcon, CloseIcon } from "./icons.jsx";

export function Spinner({ label = "Loading" }) {
  return (
    <span className="spinner-wrap" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PageLoader({ label = "Loading" }) {
  return (
    <div className="page-loader">
      <Spinner label={label} />
    </div>
  );
}

export function Alert({ type = "info", children, onDismiss }) {
  return (
    <div className={`alert alert-${type}`} role="status">
      <div className="alert-body">{children}</div>
      {onDismiss ? (
        <button
          type="button"
          className="alert-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <CloseIcon size={16} />
        </button>
      ) : null}
    </div>
  );
}

export function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();
  const tones = {
    "in stock": "success",
    paid: "success",
    delivered: "success",
    confirmed: "info",
    processing: "info",
    shipped: "info",
    "pre-order": "warning",
    pending: "warning",
    "out of stock": "danger",
    failed: "danger",
    cancelled: "danger",
    refunded: "neutral",
    admin: "brand",
    user: "neutral",
  };

  return <Badge tone={tones[value] || "neutral"}>{status || "unknown"}</Badge>;
}

export function EmptyState({ title, description, action, icon }) {
  return (
    <div className="empty-state">
      {icon ? <div className="empty-icon">{icon}</div> : null}
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ lines = 3 }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span
          key={index}
          style={{ width: `${Math.max(35, 100 - index * 12)}%` }}
        />
      ))}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "default", icon }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon ? <span className="stat-icon">{icon}</span> : null}
      </div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action ? <div className="section-action">{action}</div> : null}
    </div>
  );
}

export function TextLink({ href, children }) {
  return (
    <Link href={href} className="text-link">
      {children}
      <ArrowRightIcon size={15} />
    </Link>
  );
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <label className="field" htmlFor={htmlFor}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : null}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function TableShell({ children, empty }) {
  if (empty) return empty;

  return (
    <div className="table-wrap">
      <table className="table">{children}</table>
    </div>
  );
}
