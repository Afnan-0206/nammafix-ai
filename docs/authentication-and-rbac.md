# Authentication and authorization

Citizen registration validates the body strictly and always assigns `citizen`; role fields are rejected. Passwords use bcryptjs (12 rounds). Login uses a generic invalid-credential message. Inactive users cannot authenticate or use protected endpoints.

The API issues 15-minute access and 7-day refresh JWTs in HttpOnly cookies. The refresh token carries a token version stored on the user; logout increments that version and clears cookies. Production cookies use `Secure`; deployments on separate sites need `COOKIE_SAME_SITE=none` and HTTPS. Mutating requests with an authenticated access cookie also require a matching `nf_csrf` cookie and `X-CSRF-Token` header. CORS allows only configured client origins with credentials.

| Action | Guest | Citizen | Officer | Admin |
|---|---:|---:|---:|---:|
| Browse public registry and safe details | Yes | Yes | Yes | Yes |
| Submit complaint | No | Yes | No | No |
| Read private report/history | No | Own only | Authorized scope | All |
| Verify complaint | No | No | Authorized scope | Yes |
| Add progress/resolution evidence | No | No | Authorized scope | Yes |
| Confirm/reopen own resolution | No | Own only | No | No |
| Assign officer/manage users | No | No | No | Yes |
| Platform-wide detailed analytics | No | No | No | Yes |

Authorization is enforced in Express as well as by protected React routes. Officer scope is an explicit assignment or matching department and configured ward. Public complaint responses omit reporter details. Admin and officer accounts are provisioned through the local environment-backed seed or admin-only officer creation endpoint; there is no public admin creation route.

## Security controls

Helmet, explicit credentialed CORS, login/registration rate limit, Zod input validation, bcrypt, JWT expiry, CSRF, ownership/scope checks, status-transition validation, MIME/size upload filters and centralized safe errors. Production image uploads fail closed when Cloudinary is missing.
