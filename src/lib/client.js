"use client";

/**
 * Small browser-side API client used by the App Router pages.
 *
 * It keeps every request same-origin (so the HTTP-only session cookie is sent),
 * parses JSON consistently, and turns API error envelopes into Error objects
 * with `status` and `data` attached.
 */
export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let body = options.body;

  if (body && !isFormData && typeof body !== "string") {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(body);
  }

  const response = await fetch(path, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers,
    body,
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || response.statusText || "Request failed",
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function formatCurrency(value) {
  const amount = Number(value);

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDate(value, options = {}) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  return formatDate(value, { dateStyle: "medium", timeStyle: "short" });
}

export function getErrorMessage(error) {
  if (!error) return "Something went wrong.";

  const errors = error.data?.errors;

  if (errors && typeof errors === "object") {
    const messages = Object.values(errors)
      .flat()
      .filter(Boolean);

    if (messages.length) return messages.join(" ");
  }

  return error.message || "Something went wrong.";
}

export function getProductImage(product) {
  const image = product?.images?.[0];
  return image?.url || image || "/images/default-product-image.jpg";
}

export function getCartCount(cart) {
  if (!Array.isArray(cart)) return 0;
  return cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
}

export function buildQuery(params) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, value);
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}
