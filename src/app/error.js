"use client";

import Link from "next/link";

export default function GlobalError({ error, reset }) {
  return (
    <div className="container centered-page">
      <div className="status-page">
        <div className="status-icon is-danger">!</div>
        <h1>Something went wrong</h1>
        <p>
          {error?.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-secondary">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
