import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Keep Turbopack rooted in this project. Without this, Next can walk up to
  // a parent folder that happens to contain an unrelated lockfile.
  turbopack: {
    root: projectRoot,
  },

  // These packages ship native/large Node.js dependencies. Keeping them
  // external avoids bundling issues inside the App Router server runtime.
  serverExternalPackages: [
    "mongoose",
    "cloudinary",
    "stripe",
    "@sendgrid/mail",
    "bcryptjs",
  ],

  /**
   * Legacy Express URLs are kept alive so existing clients (mobile apps,
   * scripts, webhooks) do not need to change in lockstep with this migration.
   * Filesystem routes (pages) always win over rewrites, so `/account` and
   * `/admin` still render the new Next.js pages.
   */
  async rewrites() {
    return [
      { source: "/health", destination: "/api/health" },
      { source: "/auth/:path*", destination: "/api/auth/:path*" },
      { source: "/password/:path*", destination: "/api/password/:path*" },
      { source: "/products/:path*", destination: "/api/products/:path*" },
      { source: "/account/:path*", destination: "/api/account/:path*" },
      { source: "/admin/:path*", destination: "/api/admin/:path*" },
    ];
  },
};

export default nextConfig;
