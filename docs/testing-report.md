# Testing report

## Automated suite

Run `npm test` from the repository root. The server suite uses `node:test`, Supertest and a separate `mongodb-memory-server` database; it does not use Atlas or local production data.

Current integration coverage includes citizen registration and role-escalation rejection, duplicate registration, invalid credentials, password response safety, guest submission rejection, citizen/admin RBAC, complaint persistence/reference/status, non-persistent duplicate preview, privacy-safe public detail, own report list, unassigned officer denial, admin verify/assignment, resolution evidence requirement, citizen confirmation, forged image signature rejection, refresh invalidation on logout and deterministic triage output.

`npm run build` builds the Vite production assets. The existing frontend still emits the bundler's large-chunk advisory due to Three.js and the 3D scenes.

## Not yet covered by automated tests

Cloudinary upload, assignment reassignment, the full status transition matrix, citizen reopen ownership, unrelated complaint duplicate rejection and geographic radius, admin aggregations, ward/departments/trends correctness, inactive account behavior, and cross-origin browser cookie/CSRF flows need additional tests. Do not treat this partial suite as the entire acceptance matrix.

## Manual smoke test after local setup

1. Start MongoDB and configure `server/.env`; start both apps.
2. Register a citizen, sign out and sign in again, and verify My Reports survives refresh.
3. Submit an issue with a JPG and one without GPS; confirm unique references and uploaded image URLs.
4. Seed local demo roles and sign in as admin; verify a report and assign it to an officer.
5. Sign in as the officer, progress the case and submit resolution description plus an after photo.
6. Sign in as the reporting citizen, inspect before/after evidence, confirm or reopen, then review history.
7. Try the same endpoints as guest, another citizen, an unassigned officer and an inactive account.

## Recorded local results

See the final implementation report for the most recent command output. Results must be updated after each code change; cloud behavior cannot be verified without the required service credentials.
