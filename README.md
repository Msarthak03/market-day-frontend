# Market Day

A responsive grocery storefront built with React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form and Zod.

[Changelog and verification steps](CHANGELOG.md)

## Features

- Search suggestions, category filters, sorting and pagination
- Product photography, stock indicators and quick add
- Cart drawer, savings summary and two-step checkout
- Admin tools for categories, products and inventory

## Run locally

Use Node.js 24 and npm. A separately running sb-ecom Spring Boot API is required. Use an isolated development database because the original backend can recreate its schema at startup.

1. Install dependencies with `npm ci`.
2. If needed, copy `.env.example` to `.env.local`. The default Vite proxy sends `/api` to `http://localhost:8080`. Change BACKEND_ORIGIN to point to your development server. VITE_API_BASE_URL defaults to /api.
3. Run `npm run dev` and open the URL printed by Vite.
4. Sign in to browse the catalog. An administrator can create a category and add products in the Admin workspace.

Never put secrets in browser settings. Serve the production build from dist with same-origin API forwarding, cookies and SPA fallback for non-API routes.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Browser tests in e2e require an explicitly disposable environment and write test records. Review the setup in [the test](e2e/shop.spec.ts) before running `npm run e2e`.

## Scope

Prices assume INR. Checkout records a payment preference and does not process payments. Confirmation is session-only. The API does not serve uploaded files, so 16 named products use [local photographs](PHOTO_CREDITS.md). Other products show a placeholder. Backend authorization and payment verification must be addressed before public deployment.
