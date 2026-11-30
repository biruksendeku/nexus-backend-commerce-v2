# Nexus Commerce

A full-stack e-commerce application built with **Next.js 16 App Router**, **React 19**, and **MongoDB**. It includes a customer storefront, verified-account authentication, a session-backed cart, Stripe checkout, Cloudinary product images, transactional email, an admin dashboard, and an OpenAPI reference.

The project started as an Express API and has been migrated to Next.js route handlers. Existing API URLs are kept alive through rewrites, so older clients can continue to call the same paths while the app itself runs as a single Next.js deployment.

---

## Features

### Storefront
- Product catalog with search, category filters, sorting, and pagination
- Product detail modal with image gallery and quantity controls
- Session-backed cart that follows the customer across devices
- Wishlist support
- Account area with profile, security settings, and order history
- Responsive UI with accessible forms, focus states, and reduced-motion support

### Authentication & security
- Email/password registration and login
- Google OAuth sign-in
- Email verification and password reset flows
- Server-side sessions stored in MongoDB with an HTTP-only `nexus.sid` cookie
- Role-based access control (`user` / `admin`)
- bcrypt password hashing
- Zod request validation
- In-memory rate limiting for API and authentication routes
- Centralized error handling with critical errors written to MongoDB

### Commerce operations
- Stripe Checkout session creation
- Stripe webhook handling for completed payments, failures, and refunds
- Order lifecycle and payment status tracking
- Cloudinary uploads for product images
- Admin dashboard with revenue, order, product, customer, and error-log views
- Product create/edit/delete, order status updates, user role management, and error-log cleanup

### Developer experience
- Next.js App Router route handlers under `src/app/api`
- Shared route wrapper for database connection, validation, rate limiting, and errors
- Framework-agnostic controllers under `src/server/controllers`
- Reusable services and utilities under `src/services` and `src/utils`
- OpenAPI JSON at `/api/docs` and a browsable reference at `/docs`
- Node test runner for utility tests

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19, plain CSS |
| Language | JavaScript (ES modules) |
| Database | MongoDB with Mongoose 9 |
| Auth | Custom opaque-token sessions + Google OAuth |
| Validation | Zod 4 |
| Payments | Stripe |
| Images | Cloudinary |
| Email | SendGrid |
| Tests | Node.js test runner |

---

## Project structure

```text
.
├── public/
│   └── images/default-product-image.jpg
├── src/
│   ├── app/
│   │   ├── api/                 # Next.js route handlers
│   │   ├── account/             # Customer account UI
│   │   ├── admin/               # Admin dashboard UI
│   │   ├── cart/                # Cart UI
│   │   ├── checkout/            # Stripe checkout UI
│   │   ├── docs/                # OpenAPI reference UI
│   │   ├── login/
│   │   ├── register/
│   │   ├── forgot-password/
│   │   ├── password/reset/[token]/
│   │   ├── payment/success/
│   │   ├── payment/cancel/
│   │   ├── globals.css
│   │   ├── layout.js
│   │   └── page.js
│   ├── components/              # Shared client UI
│   ├── config/                  # Stripe, Cloudinary, SendGrid config
│   ├── lib/                     # API, auth, DB, validation, upload helpers
│   ├── models/                  # Mongoose models
│   ├── server/controllers/      # Request handlers
│   ├── services/                # Email, device, geolocation services
│   └── utils/                   # Query, email, math, and date helpers
├── tests/
├── .env.example
├── jsconfig.json
├── next.config.mjs
└── package.json
```

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

If you do not want a lockfile in this workspace, use:

```bash
npm install --no-package-lock
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in real credentials:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Next.js loads `.env` automatically. The scripts intentionally run on port **8000** so the default `BASE_URL` and Google callback URL work without extra changes.

### 3. Run the development server

```bash
npm run dev
```

Open <http://localhost:8000>.

### 4. Production build

```bash
npm run build
npm start
```

`npm start` also serves on port 8000. If you change the port, update `BASE_URL`, `GOOGLE_CALLBACK_URL`, and the scripts in `package.json`.

### 5. Run tests

```bash
npm test
```

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | Recommended | `development` or `production` |
| `PORT` | Recommended | Documentation/default port; scripts use 8000 |
| `BASE_URL` | Yes | Public app URL used in emails and Stripe redirects |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `SALT` | Recommended | bcrypt salt rounds |
| `API_RATE_LIMITER_TIME` | No | API rate-limit window in minutes |
| `AUTH_RATE_LIMITER_TIME` | No | Auth rate-limit window in minutes |
| `PUBLIC_RATE_LIMITER_TIME` | No | Public rate-limit window in minutes |
| `TOKEN_EXPIRATION_DAY` | No | Verification/reset token lifetime in days |
| `TOKEN_STRING_LENGTH` | No | Generated token length |
| `MAX_IMAGE_LIMIT` | No | Maximum images per product (default 5) |
| `MAX_IMAGE_SIZE` | No | Maximum image size in MB (default 5) |
| `RECENT_DAY_AGE` | No | Dashboard “recent” window in days |
| `POPULAR_PRODUCTS_SOLD` | No | Sales threshold for popular products |
| `TOP_SELLING_PRODUCTS` | No | Number of top-selling products returned |
| `TAX_PERCENT` | No | Tax percentage applied at checkout |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `CLOUDINARY_FOLDER_NAME` | No | Cloudinary upload folder |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | Optional | Google OAuth callback URL |
| `SENDGRID_API_KEY` | Yes | SendGrid API key |
| `NOREPLY_EMAIL` | Yes | Verified SendGrid sender address |
| `YOUR_COMPANY_NAME` | No | Brand name in emails and footer |
| `YOUR_COMPANY_ADDRESS` | No | Company address in email templates |
| `DEFAULT_COUNTRY` | No | Default shipping country |

> Never commit `.env` or real credentials. `.env` is ignored by git.

---

## API overview

All API routes live under `/api`. The full OpenAPI document is available at:

- **Human-readable reference:** `/docs`
- **Raw JSON:** `/api/docs`
- **Health check:** `/api/health`

### Main groups

| Group | Example routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/google`, `GET /api/auth/logout` |
| Verification | `GET /api/verify/email/:token`, `POST /api/verify/resend-verification` |
| Password | `POST /api/password/forgot-password`, `GET /api/password/reset/:token` |
| Account | `GET/PATCH /api/account/profile`, `PATCH /api/account/change-password`, `DELETE /api/account/delete` |
| Products | `GET /api/products`, `GET /api/products/cart`, `POST /api/products/add-to-cart/:id` |
| Orders | `GET /api/products/order-history`, `GET /api/products/order-history/:id` |
| Payment | `POST /api/payment/create-payment`, `POST /api/payment/webhook` |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/products`, `GET /api/admin/orders`, `GET /api/admin/users`, `GET /api/admin/errors` |

### Legacy Express-style URLs

The following rewrites keep older clients working:

| Legacy path | Next.js destination |
| --- | --- |
| `/health` | `/api/health` |
| `/auth/*` | `/api/auth/*` |
| `/password/*` | `/api/password/*` |
| `/products/*` | `/api/products/*` |
| `/account/*` | `/api/account/*` |
| `/admin/*` | `/api/admin/*` |

Filesystem pages win over rewrites, so `/account` and `/admin` still render the new UI. The password-reset email link points to `/password/reset/:token`, which is handled by a dedicated page that calls the API and shows the result.

---

## Authentication and sessions

- A random opaque token is stored in the `nexus.sid` HTTP-only cookie.
- The token maps to a `Session` document in MongoDB.
- Sessions expire after 7 days through a Mongo TTL index.
- The cart is stored on the session document, not in the browser.
- `requireUser()`, `requireVerifiedUser()`, and `requireAdmin()` enforce access inside controllers.
- Google OAuth uses a short-lived `nexus.oauth_state` cookie for CSRF protection.

---

## Stripe setup

1. Add `STRIPE_SECRET_KEY` to `.env`.
2. Create a webhook endpoint pointing to:
   - Local: `http://localhost:8000/api/payment/webhook`
   - Production: `https://your-domain.com/api/payment/webhook`
3. Subscribe to:
   - `checkout.session.completed`
   - `payment_intent.payment_failed`
   - `charge.refunded`
4. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
5. For local testing, use the Stripe CLI:

```bash
stripe listen --forward-to localhost:8000/api/payment/webhook
```

The webhook route reads the raw request body before signature verification, which Stripe requires.

---

## Cloudinary setup

Create a Cloudinary account and add the cloud name, API key, and API secret to `.env`. Product images are uploaded through the admin dashboard using `multipart/form-data`; the server validates file type and size before uploading.

---

## Google OAuth setup

1. Create an OAuth client in the Google Cloud console.
2. Add the authorized redirect URI:
   - `http://localhost:8000/auth/google/callback`
3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL`.

The callback route exchanges the authorization code manually and fetches the Google profile.

---

## Email setup

Transactional email is sent through SendGrid. Verify your sender address in SendGrid and set `NOREPLY_EMAIL` and `SENDGRID_API_KEY`. Email templates include verification, password reset approval, password change, account deletion, order confirmation, payment failure, and refund messages.

---

## Deployment notes

- Set `BASE_URL` to the public HTTPS URL.
- Use a production MongoDB cluster and a strong `SALT` value.
- In production, the session cookie uses `secure` and `sameSite=none`.
- The included rate limiter is in-memory and suitable for a single instance. For multi-instance or serverless deployments, put a shared limiter such as Redis/Upstash in front of the app.
- Configure the Stripe webhook for the production URL.
- Make sure the Cloudinary folder exists or allow Cloudinary to create it.
- Run `npm run build` before `npm start`.

---

## Migration notes

The migration from Express to Next.js changed the internal structure while preserving the public API surface:

- Express routers/controllers became App Router route handlers and framework-agnostic controllers.
- Passport and `express-session` were replaced with Mongo-backed opaque sessions.
- `express-validator` was replaced with Zod schemas and a shared `validate()` helper.
- Multer was replaced with Fetch `FormData` parsing and Cloudinary uploads.
- `express-rate-limit` was replaced with an in-process limiter.
- Swagger UI was replaced with an OpenAPI JSON endpoint and a custom `/docs` page.
- The static product placeholder image moved to `public/images`.

---

## License

MIT
