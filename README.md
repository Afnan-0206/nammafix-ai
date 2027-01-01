# NammaFix — Civic issue reporting

NammaFix helps residents report local civic issues and follow how they are reviewed, assigned and resolved. Built as a Bengaluru-focused academic prototype, it demonstrates a transparent complaint lifecycle instead of replacing an official municipal service.

## Try the interactive prototype

[Open NammaFix](https://nammafix-ai.vercel.app/) · No account or backend required.

1. Select **Create demo report**, or fill the form with the supplied fictional example.
2. Open **City reports** or **My reports**. The new report appears immediately and remains in this browser after a refresh.
3. Switch between Resident, Admin and Officer in the header; open a report to verify, assign, start a repair, record a sample repair note, confirm or reopen.
4. Use **Reset demo** in the footer to return to the bundled sample reports.

The hosted site is a browser-only demonstration, not a live complaint service. Data is kept in browser localStorage; visitors cannot see each other's reports, and clearing browser data removes the demo state. The role selector is simulated, not authentication. Do not enter real personal information, upload real evidence, or use this site for actual municipal complaints.

## Who it is for

| Role | What you can do |
| --- | --- |
| Resident | Register, report an issue with location and optional photo, track your reports and confirm or reopen a resolution. |
| Officer | Review assigned work, record progress and submit resolution evidence. |
| Administrator | Manage officers, verify and assign complaints, and inspect service metrics. |

A typical workflow is **report → verify → assign → progress → resolution evidence → resident review**. Each recorded event contributes to the complaint history.

## Run the full local engineering demo

**Meetup demo** — Run `npm run demo` and open [the local app](http://127.0.0.1:4178). See the [three-minute walkthrough](MEETUP.md). The demo uses temporary accounts and a fresh local database. Normal development and production use the configuration below.

**NammaFix AI — Bengaluru Civic Grievance Management Platform** is a student-built academic prototype. It is not affiliated with BBMP or any government authority. Complaint records and operational statistics may include demonstration data.

The repository retains a separate full-stack implementation for local engineering and meetup demonstrations. React/Vite is the frontend. The Express API and MongoDB/Mongoose backend provide citizen accounts, complaint submission and tracking, role-based officer/admin features, image storage, and an append-only issue event history. The active interface focuses on reporting, assignment, repair evidence and citizen review. Legacy visualizations are excluded from the active routes.

## Requirements

- Node.js 20 or later and npm
- MongoDB replica set (single-node local replica set is sufficient), or MongoDB Atlas. Standalone MongoDB is not supported for audited complaint mutations.
- Cloudinary credentials for persistent image uploads in production; local development stores files under `server/uploads/`

## Local setup

```bash
npm install
npm install --prefix server
cp server/.env.example server/.env # Bash or PowerShell alias
```

For a local MongoDB instance, start `mongod --replSet rs0 --bind_ip 127.0.0.1 --dbpath <your-data-directory>` and initialize once from `mongosh` with `rs.initiate()`. Use `mongodb://127.0.0.1:27017/nammafix?replicaSet=rs0`. Atlas already supplies a transaction-capable cluster.

Edit `server/.env` and set a replica-set MongoDB URI plus two different random JWT secrets (at least 32 characters each). Do not commit `.env` files. The Vite proxy sends `/api` and `/uploads` to port 4000.

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- API health: `http://localhost:4000/api/health`

Useful commands:

```bash
npm run dev:client
npm run dev:server
npm run build
npm test
```

## Local demonstration accounts

The seed command creates one citizen, officer, admin and optional demo issue records. Supply credentials explicitly in `server/.env`; there are no committed default passwords:

```env
SEED_CITIZEN_NAME=Demo Citizen
SEED_CITIZEN_EMAIL=citizen@example.test
SEED_CITIZEN_PASSWORD=choose-a-long-local-password
SEED_OFFICER_NAME=Demo Officer
SEED_OFFICER_EMAIL=officer@example.test
SEED_OFFICER_PASSWORD=choose-a-different-long-password
SEED_OFFICER_DEPARTMENT=BBMP Road Infrastructure
SEED_OFFICER_WARD=84
SEED_ADMIN_NAME=Demo Admin
SEED_ADMIN_EMAIL=admin@example.test
SEED_ADMIN_PASSWORD=choose-another-long-password
```

Then run `npm run seed --prefix server`. This command refuses to run when `NODE_ENV=production`. It skips existing accounts and marks seeded complaints `isDemoData: true`. Public registration can only create citizen users. Provision admin and officer users with the seed script or admin officer-management screen.

## Architecture

| Mode | UI | Data | Permissions |
| --- | --- | --- | --- |
| Hosted prototype | React/Vite | Browser localStorage and bundled examples | Simulated role selector; no sign-in |
| Local full-stack | React/Vite | Express and MongoDB replica set | JWT cookies, CSRF protection, server-side role checks |

## Deployment outline

The public Vercel site intentionally runs the browser-only prototype; it does not connect to any backend. No backend credentials or environment variables are needed for this deployment. To exercise the public mode on a local build, set `VITE_BROWSER_PROTOTYPE=1` before running `npm run build` and use `npm run preview`.

### Optional full-stack configuration (kept for local development)

Deploy `server/` as a Node service with `npm install` and `npm start`. Configure `MONGODB_URI`, two distinct JWT secrets, `CLIENT_ORIGIN` (comma-separated exact frontend origins), and Cloudinary credentials. For separate frontend/backend domains set `COOKIE_SAME_SITE=none` and use HTTPS. Configure `/api/health` as the service health check. The existing local API client accepts `VITE_API_BASE_URL` for development, but the public entry point intentionally does not mount the API client. A future full-stack hosted deployment would require an explicit architecture change and verification rather than setting this variable alone. Keep the existing SPA rewrite in `vercel.json`.

See [deployment guide](docs/deployment-guide.md) for Atlas, Render, Vercel and Cloudinary setup. No backend cloud service is configured by this repository change.

## Project layout

```text
src/             React app, auth context, API client and pages
server/src/      Express app, Mongoose models, routes, controllers and services
server/tests/    Supertest integration tests using an isolated in-memory MongoDB
docs/            Architecture, data model, API, RBAC, test, deploy and sprint docs
```

## Prototype data and limitations

- The bundled `initialIssues.js` records and civic photos are illustrative frontend fixtures; they are not imported automatically into user accounts or the database.
- Auth uses short-lived JWT access and refresh cookies, CSRF double-submit headers for cookie-authenticated mutations, strict configured CORS, and database-backed refresh invalidation.
- Triage is deterministic keyword rules, not a neural model or image analysis. SLA values are prototype targets, not government guarantees.
- Local filesystem uploads are for development only. Production image uploads are rejected unless Cloudinary is configured.
- Full-stack cloud deployment is not enabled. Its database, image storage, production origins and real-device authentication would need separate verification before enabling it.
- The automated suite covers core registration, RBAC, complaint submission/privacy, status authorization, logout, and triage. It does not cover every acceptance item in the original brief.

## Troubleshooting

- **Public prototype:** no API requests are expected. If you open an older deployment showing “Could not refresh reports”, reload the current hosted version; the browser-only mode does not require a server.
- **Local full-stack mode:** check `http://localhost:4000/api/health`. Expect JSON containing the API status and database connection. An HTML document instead of JSON means the API route or proxy is misconfigured.
- **Browser storage unavailable:** the prototype still works in memory, but changes may disappear when refreshed. It shows a notice instead of claiming persistence.

## Documentation

- [Architecture](docs/architecture.md)
- [Database schema](docs/database-schema.md)
- [API documentation](docs/api-documentation.md)
- [Authentication and RBAC](docs/authentication-and-rbac.md)
- [Testing report](docs/testing-report.md)
- [Deployment guide](docs/deployment-guide.md)
- [Sprint plan](docs/sprint-plan.md)
- [Team contribution template](docs/team-contribution-template.md)

### Audit consistency

Complaint creation, status/assignment, progress and repair evidence changes commit together with their event. A concurrent write based on a stale document version returns HTTP 409: refresh and retry. Attachments are staged before the transaction; on known rollback, only staged evidence is deleted with three cleanup attempts. If a commit outcome is unknown, evidence is retained to avoid deleting a successfully referenced image; an operator must reconcile the request before retrying. Cleanup failures are logged for operator cleanup. The local demo and integration tests run isolated in-memory MongoDB replica sets.
