# Deployment guide

> **Current public site:** the Vercel deployment is a frontend-only prototype with browser-local data. The steps below document the retained full-stack architecture for local engineering or a future explicitly approved deployment. Do not configure live credentials or deploy a backend for the public prototype.

## MongoDB Atlas

Create a database user with the minimum needed database permissions, configure network access for the backend host, and set the resulting URI as `MONGODB_URI`. Do not place database credentials in Vite variables. Use a separate database for local and automated tests.

## Backend on Render or similar Node host

Set root directory to `server`, build/install command to `npm install`, start command to `npm start`, and health path to `/api/health`. Configure `PORT`, `NODE_ENV=production`, `MONGODB_URI`, distinct random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`, exact allowed `CLIENT_ORIGIN` values, `COOKIE_SAME_SITE=none`, and all three Cloudinary credentials. Use HTTPS. Do not run the seed command in production.

Cloudinary is mandatory for production image uploads. The API rejects uploads in production when Cloudinary is not configured; local disk is only a development adapter.

## Frontend on Vercel

Use the repository root and `npm run build`. The public build does not mount the backend API client. No `VITE_API_BASE_URL` is needed. Existing `vercel.json` rewrites support client-side routes. A future full-stack hosted version requires consciously changing the entry-point mode and verifying authentication, storage, and the API before release.

## Cross-origin cookies

The API must allow the exact Vercel origin in `CLIENT_ORIGIN`, with credentials enabled. Since Vercel and Render generally use different sites, set `COOKIE_SAME_SITE=none`; production cookies are Secure. Verify login, refresh, logout and a CSRF-protected multipart report from the deployed browser origins.

## Status

Repository configuration is prepared, but Atlas, Cloudinary, Vercel and Render credentials were not provided here. No remote service deployment is claimed.
