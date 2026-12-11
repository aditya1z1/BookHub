# BookHub

BookHub is a React + Vite marketplace frontend with an Express, MongoDB, and JWT authentication API.

## Start the application locally

Prerequisites: Node.js and a running MongoDB instance (local MongoDB or MongoDB Atlas).

1. Open the `vite-project` folder in VS Code.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a private `JWT_SECRET` of at least 32 characters. Keep `.env` private; it is ignored by Git.
3. In the first VS Code terminal, start the API: `npm run server`.
4. In a second terminal, start the frontend: `npm run dev`.
5. Open the Vite URL shown in the second terminal, usually `http://localhost:5173`.

The Vite development server proxies `/api` requests to Express on port 4000.

## Seller workspace

Seller accounts can open `/dashboard/seller` for the overview, book listings, orders, earnings, and seller profile. Listing create, update, and delete endpoints require a seller JWT; update/delete queries are scoped to the authenticated seller ID. Sellers can only advance their own order items from Processing to Shipped to Delivered. `SELLER_COMMISSION_RATE` is a decimal from `0` to `1` (for example `0.10` for 10%).

Seller API routes are under `/api/seller`. Public catalog listings are available from `GET /api/books`. The seller order view supports paid orders and buyer cash-on-delivery orders.

Buyer dashboard APIs are under `/api/buyer`. Checkout currently creates cash-on-delivery orders; no online payment gateway is connected. Cancellation is available only while every item is still Processing. Product reviews are accepted only for delivered orders.

## Create the first admin

Public registration only accepts the Buyer and Seller roles. For a one-time admin account, set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and `ADMIN_PASSWORD` in the private `.env` file, then run `npm run admin:setup`. The setup script refuses to create a second admin. Admin credentials are never accepted by the public registration endpoint.

## Authentication API

- `POST /api/auth/register` — buyer or seller registration
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET /api/dashboards/buyer`, `/seller`, `/admin` — signed-in role-specific access

Passwords are hashed with bcryptjs before MongoDB writes. JWTs are held in HTTP-only, SameSite cookies, and role permissions are verified by Express on every protected dashboard request. Password reset links are sent using the optional SMTP settings in `.env.example`; during local development without SMTP, the reset URL is returned to the forgot-password screen.

## Build

Run `npm run build` to generate the frontend production build. Configure `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, and SMTP values for deployment. Use HTTPS in production so the authentication cookie is secure.
