# Architecture

NammaFix uses the existing React 18/Vite frontend and a separate Node/Express API. Mongoose persists accounts, complaints and issue events in MongoDB. Multer validates image uploads; local development writes to `server/uploads`, while production requires Cloudinary. Vite proxies API and local upload paths during development.

```mermaid
flowchart LR
  Citizen[Citizen browser] --> Web[React + Vite]
  Officer[Officer browser] --> Web
  Admin[Admin browser] --> Web
  Web -->|HTTPS, HttpOnly cookies, CSRF header| API[Express REST API]
  API --> Auth[Authentication and RBAC]
  API --> Services[Triage, duplicate detection, SLA]
  API --> DB[(MongoDB / Mongoose)]
  API -->|Production images| Cloudinary[Cloudinary]
  API -->|Local development files| Disk[server/uploads]
```

The public registry exposes privacy-safe complaint details. Private reporter details and audit history require a valid session and ownership, assignment or admin access. Demo fixture issues are excluded from production API analytics and are labeled in the existing visual sample views. The Bengaluru digital twin and machinery components are illustrative scenes, not live government data feeds.

## Use cases

```mermaid
flowchart TB
  Guest --> PublicRegistry[Browse public complaint registry]
  Citizen --> Register[Register and sign in]
  Citizen --> Submit[Submit complaint and evidence]
  Citizen --> Track[Track own reports and history]
  Citizen --> Confirm[Confirm resolution or reopen]
  Officer --> Assigned[Review authorized ward or assigned complaints]
  Officer --> Progress[Record inspection and progress]
  Officer --> Resolve[Submit resolution evidence]
  Admin --> Manage[Manage users and departments]
  Admin --> Assign[Verify and assign complaints]
  Admin --> Analytics[Review platform analytics]
```

## Main flows

- Authentication is a server-issued access JWT and refresh JWT in HttpOnly cookies. Mutating authenticated requests include a double-submit CSRF token.
- Complaint creation validates fields, stores images, runs transparent rules triage, suggests recent duplicates, creates a reference and appends an initial event.
- Status changes go through a transition service and append IssueEvent records. Admin assignment and officer resolution have dedicated endpoints.
- Analytics endpoints use MongoDB aggregation. Detailed overview is admin-only; officer analytics are scoped by their department and ward.

## Deployment boundaries

The frontend and API are independently deployable. Atlas and Cloudinary are configured through server environment variables. No deployed backend or external government integration is represented as configured by this codebase.
