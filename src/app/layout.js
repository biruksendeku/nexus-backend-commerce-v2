import "./globals.css";

import { SessionProvider } from "@/components/session-provider";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";

export const metadata = {
  title: {
    default: "Nexus Commerce",
    template: "%s | Nexus Commerce",
  },
  description:
    "A modern e-commerce storefront and API powered by Next.js, MongoDB, Stripe, Cloudinary, and SendGrid.",
};

export const viewport = {
  themeColor: "#0b1220",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <SiteHeader />
          <main className="site-main">{children}</main>
          <SiteFooter />
        </SessionProvider>
      </body>
    </html>
  );
}
