/**
 * Read a request body as JSON, URL-encoded form data, or multipart form data.
 *
 * Next route handlers expose the raw Fetch API Request, so unlike Express there
 * is no `req.body` pre-parsed for us. This helper keeps controllers readable
 * and lets HTML forms post to the same API endpoints as JSON clients.
 */
export async function readBody(request) {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return await request.json();
    } catch {
      return {};
    }
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData();
    return Object.fromEntries(form.entries());
  }

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const body = {};

    for (const [key, value] of form.entries()) {
      if (typeof value === "string") {
        if (key.endsWith("[]")) {
          const actualKey = key.slice(0, -2);
          body[actualKey] = body[actualKey] || [];
          body[actualKey].push(value);
        } else {
          body[key] = value;
        }
      } else {
        body[key] = body[key] || [];
        body[key].push(value);
      }
    }

    return body;
  }

  return {};
}

export function getSearchParams(request) {
  return Object.fromEntries(new URL(request.url).searchParams.entries());
}

export function wantsJson(request) {
  const accept = request.headers.get("accept") || "";
  const contentType = request.headers.get("content-type") || "";

  return (
    accept.includes("application/json") ||
    contentType.includes("application/json")
  );
}

export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  if (forwarded) return forwarded.split(",")[0].trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
