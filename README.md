# NammaFix — Civic issue reporting

NammaFix helps residents report local civic issues and follow how they are reviewed, assigned and resolved. Built as a Bengaluru-focused academic prototype, it demonstrates a transparent complaint lifecycle instead of replacing an official municipal service.

## Who it is for

| Role | What you can do |
| --- | --- |
| Resident | Register, report an issue with location and optional photo, track your reports and confirm or reopen a resolution. |
| Officer | Review assigned work, record progress and submit resolution evidence. |
| Administrator | Manage officers, verify and assign complaints, and inspect service metrics. |

A typical workflow is **report → verify → assign → progress → resolution evidence → resident review**. Each recorded event contributes to the complaint history.

## Try it

**Meetup demo** — Run `npm run demo` and open [the local app](http://127.0.0.1:4178). See the [three-minute walkthrough](MEETUP.md). The demo uses temporary accounts and a fresh local database. Normal development and production use the configuration below.

**NammaFix AI — Bengaluru Civic Grievance Management Platform** is a student-built academic prototype. It is not affiliated with BBMP or any government authority. Complaint records and operational statistics may include demonstration data.

The React/Vite interface is the frontend. An Express API and MongoDB/Mongoose backend provide citizen accounts, complaint submission and tracking, role-based officer/admin features, image storage, and an append-only issue event history. The active interface focuses on reporting, assignment, repair evidence and citizen review. Legacy visualizations are excluded from the active routes.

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

## Deployment outline

Deploy `server/` as a Node service with `npm install` and `npm start`. Configure `MONGODB_URI`, two distinct JWT secrets, `CLIENT_ORIGIN` (comma-separated exact frontend origins), and Cloudinary credentials. For separate frontend/backend domains set `COOKIE_SAME_SITE=none` and use HTTPS. Configure `/api/health` as the service health check. Vercel builds the repository root with `npm run build`; set `VITE_API_BASE_URL` to the deployed backend origin. Keep the existing SPA rewrite in `vercel.json`.

See [deployment guide](docs/deployment-guide.md) for Atlas, Render, Vercel and Cloudinary setup. No cloud service is configured or claimed as deployed by this repository change.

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
- Atlas credentials, Cloudinary credentials, production origins, cloud deployment, and a real-device browser review still need to be supplied/performed.
- The automated suite covers core registration, RBAC, complaint submission/privacy, status authorization, logout, and triage. It does not cover every acceptance item in the original brief.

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
