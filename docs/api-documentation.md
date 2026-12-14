# REST API

All endpoints are prefixed with `/api`; responses use `{ success, message, data }`. Errors use `{ success: false, message, details? }`. List endpoints return page metadata or `{ items }`.

## Auth

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a citizen; name/email/password/optional phone |
| POST | `/auth/login` | Public, rate limited | Authenticate and set cookies |
| POST | `/auth/logout` | Public | Clear cookies and invalidate refresh version |
| POST | `/auth/refresh` | Refresh cookie | Rotate session cookies |
| GET | `/auth/me` | Signed in | Restore current user |

## Complaints

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/issues` | Public | Privacy-safe paginated registry; supports `q`, `status`, `category`, `ward`, `page`, `limit` |
| GET | `/issues/:id` | Public-safe / private if authorized | Complaint detail |
| POST | `/issues/preview` | Citizen | Runs triage and duplicate suggestions without persisting the report |
| POST | `/issues` | Citizen | Multipart report; optional `images` (up to four, 5 MB each) |
| GET | `/issues/my` | Citizen | Own reports |
| GET | `/issues/:id/history` | Owner, authorized officer, admin | Append-only history |
| GET | `/issues/:id/duplicates` | Owner, authorized officer, admin | Potential matches |
| POST | `/issues/:id/verify` | Officer/admin | Verify report |
| POST | `/issues/:id/updates` | Officer/admin in scope | Add message and optional attachment |
| PATCH | `/issues/:id` | Officer/admin in scope | Record progress or adjust category, department, severity and priority with an audit event |
| POST | `/issues/:id/resolve` | Officer/admin in scope | Resolve with description and after image |
| POST | `/issues/:id/confirm-resolution` | Reporting citizen | Confirm resolution |
| POST | `/issues/:id/reopen` | Reporting citizen | Reopen with explanation |

## Officer, admin and analytics

- Officer: `GET /officer/dashboard`, `GET /officer/issues`, `PATCH /officer/issues/:id/status`, `POST /officer/issues/:id/inspection`, `POST /officer/issues/:id/resolution`.
- Admin: `GET /admin/dashboard`, `GET /admin/users`, `POST /admin/officers`, `PATCH /admin/users/:id`, `PATCH /admin/issues/:id/assign`, `GET /admin/issues`, `GET /admin/officers`.
- Analytics: `GET /analytics/overview`, `/analytics/wards`, `/analytics/departments`, `/analytics/trends` (officers receive scoped data; admins receive platform data).
- Health: `GET /health` returns API status and current Mongoose connection state.

## Complaint lifecycle

`Reported → Verified → Assigned → In Progress → Resolved → Citizen Confirmation`. Before final submission, the frontend calls the non-persistent preview endpoint and lets the citizen continue or cancel when similar reports are found. The citizen may reopen a resolved complaint with a message. Generic status changes cannot bypass transitions; resolution requires an image and description.

Prototype target windows: garbage/water 24h; road/light/drainage 48h; other infrastructure 72h. These do not represent official government timelines.
