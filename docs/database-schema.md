# MongoDB schema

## User

`name`, normalized unique `email`, private `passwordHash`, optional `phone`, `role` (`citizen | officer | admin`), optional `ward`, `zone`, `department`, `isActive`, refresh `tokenVersion`, timestamps. Password and token version are excluded from JSON output; password hash is excluded from normal queries.

## Issue

`issueId` (unique reference), title, description, category, severity, `priorityScore`, triage source/version/explanation/summary/time, department, ward, zone, location (address, latitude/longitude, GeoJSON Point), image metadata URLs, reporter and assignedOfficer references, workflow status, prototype target date, duplicate references, resolution description/before/after evidence/resolver/time, citizen confirmation/reopen timestamps, `isDemoData`, timestamps.

Indexes: unique reference, reporter, assigned officer, status, department, ward, created date, compound department/ward/status and 2dsphere location.

## IssueEvent

Issue and actor references, actor role, action, previous/new status, message, attachment metadata, timestamp. API routes append events; there are no event update/delete routes.

## Relationship diagram

```mermaid
erDiagram
  USER ||--o{ ISSUE : reports
  USER o|--o{ ISSUE : assigned_to
  ISSUE ||--o{ ISSUE_EVENT : records
  USER o|--o{ ISSUE_EVENT : acts
```

Seeded example reports carry `isDemoData: true`; they are not automatically included in public/administrative aggregates. Production seeding is refused by the explicit local seed command.
