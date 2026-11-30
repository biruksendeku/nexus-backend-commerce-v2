"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { BookIcon, SearchIcon, ShieldIcon } from "@/components/icons";
import { Alert, EmptyState, PageLoader } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client";

const METHOD_ORDER = { get: 1, post: 2, patch: 3, put: 4, delete: 5 };

export default function DocsPage() {
  const [spec, setSpec] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch("/api/docs")
      .then((data) => {
        if (active) setSpec(data);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const groups = useMemo(() => {
    if (!spec?.paths) return [];

    const term = search.trim().toLowerCase();
    const grouped = new Map();

    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        if (!METHOD_ORDER[method]) continue;

        const haystack = `${method} ${path} ${operation.summary || ""} ${
          operation.tags?.join(" ") || ""
        }`.toLowerCase();

        if (term && !haystack.includes(term)) continue;

        const tag = operation.tags?.[0] || "Other";

        if (!grouped.has(tag)) grouped.set(tag, []);
        grouped.get(tag).push({ path, method, operation });
      }
    }

    return Array.from(grouped.entries())
      .map(([tag, endpoints]) => ({
        tag,
        endpoints: endpoints.sort((a, b) => {
          const methodDiff =
            (METHOD_ORDER[a.method] || 99) - (METHOD_ORDER[b.method] || 99);
          return methodDiff || a.path.localeCompare(b.path);
        }),
      }))
      .sort((a, b) => a.tag.localeCompare(b.tag));
  }, [spec, search]);

  const totalEndpoints = useMemo(
    () =>
      spec?.paths
        ? Object.values(spec.paths).reduce(
            (total, methods) =>
              total +
              Object.keys(methods).filter((method) => METHOD_ORDER[method]).length,
            0,
          )
        : 0,
    [spec],
  );

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Loading API reference…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container docs-page">
        <Alert type="error">{error}</Alert>
        <Link href="/" className="btn btn-secondary">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="container docs-page">
      <div className="docs-hero">
        <div>
          <div className="eyebrow">
            <BookIcon size={14} /> Developer reference
          </div>
          <h1>{spec?.info?.title || "Nexus API"}</h1>
          <p>{spec?.info?.description}</p>
        </div>

        <div className="docs-meta">
          <span className="badge badge-brand">v{spec?.info?.version || "2.0.0"}</span>
          <span className="badge badge-neutral">{totalEndpoints} endpoints</span>
          <span className="badge badge-success">
            <ShieldIcon size={12} /> Cookie auth
          </span>
        </div>
      </div>

      <div className="admin-section" style={{ marginBottom: 24 }}>
        <div className="spread">
          <div>
            <h2 style={{ marginBottom: 4 }}>Base URL</h2>
            <p className="muted small" style={{ margin: 0 }}>
              Legacy Express-style paths are rewritten to the same handlers.
            </p>
          </div>
          <code className="mono">{spec?.servers?.[0]?.url || "http://localhost:8000"}</code>
        </div>
        <div className="divider" style={{ margin: "16px 0" }} />
        <div className="row">
          <Link href="/api/docs" className="btn btn-secondary btn-sm">
            Open raw OpenAPI JSON
          </Link>
          <Link href="/api/health" className="btn btn-ghost btn-sm">
            Health check
          </Link>
        </div>
      </div>

      <div className="search-box docs-search">
        <SearchIcon size={17} />
        <input
          className="input"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Filter endpoints by path, method, or summary…"
          aria-label="Filter API endpoints"
        />
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={<SearchIcon size={24} />}
          title="No matching endpoints"
          description="Try a different path, method, or tag."
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSearch("")}
            >
              Clear filter
            </button>
          }
        />
      ) : (
        <div className="docs-groups">
          {groups.map((group) => (
            <section className="docs-group" key={group.tag}>
              <h2>
                {group.tag}
                <span>{group.endpoints.length} endpoints</span>
              </h2>

              <div className="endpoint-list">
                {group.endpoints.map(({ path, method, operation }) => (
                  <div className="endpoint-card" key={`${method}-${path}`}>
                    <span className={`method method-${method}`}>
                      {method.toUpperCase()}
                    </span>
                    <span className="endpoint-path">{path}</span>
                    <span className="endpoint-summary">
                      {operation.summary || "—"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
