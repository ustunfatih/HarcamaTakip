# Todoist MCP + API v1 Playbook

Last reviewed: 2026-02-07

Primary docs:
- https://developer.todoist.com/api/v1/
- https://github.com/Doist/todoist-ai

## Setup Status (Codex)

Completed in this environment:
- Added MCP server: `https://ai.todoist.net/mcp`
- Logged in via OAuth with scope: `data:read`

Commands used:
- `codex mcp add todoist --url https://ai.todoist.net/mcp`
- `codex mcp login todoist --scopes data:read`

## Compliance Checklist (From Todoist API v1 Guidance)

### 1) Auth and scopes (least privilege first)
- Start with `data:read` for analysis-only workflows.
- Only upgrade to `data:read_write` when we need updates/completions.
- Avoid destructive scopes (`data:delete`, `project:delete`) unless explicitly required.
- Treat `backups:read` as sensitive, because it allows backup listing without MFA token flow.

### 2) OAuth/token hygiene
- Prefer OAuth access tokens over legacy personal token usage.
- If token lifecycle changes are needed, use official revoke endpoints:
  - `DELETE /api/v1/access_tokens`
  - `POST /api/v1/revoke_token`

### 3) Pagination
- Use cursor-based pagination (`next_cursor` -> `cursor`) for paginated endpoints.
- Keep request parameters stable while paginating.
- Do not parse/modify cursors.
- Do not store cursors long-term.
- Add deduplication logic for concurrent data changes.

### 4) Activity log pagination nuance
- API v1 includes `GET /api/v1/activities` with cursor-based pagination and `date_from` / `date_to`.
- Docs also contain older page/offset activity guidance in the activity log section.
- Integration default: use endpoint-level cursor params and date filters for deterministic backfills.

### 5) Request limits and payload constraints
- Request body limit on POST: 1 MiB.
- Header size limit: 65 KiB.
- Standard request timeout target: 15s (uploads have longer limit).
- Sync API limits documented as:
  - 1000 partial sync requests / 15 minutes / user
  - 100 full sync requests / 15 minutes / user
  - up to 100 commands per sync request

### 6) Error handling and retries
- Handle standard HTTP errors including 429.
- Parse JSON error payload fields (`error`, `error_code`, `error_tag`, `error_extra`, `http_code`).
- Respect retry hints when `error_extra.retry_after` is present.

### 7) Webhook security and delivery behavior
- Verify `X-Todoist-Hmac-SHA256` using app `client_secret` and raw payload bytes.
- Use `X-Todoist-Delivery-ID` for idempotency (failed deliveries reuse same ID).
- Webhook endpoint should return HTTP 200 on successful processing.
- Failed deliveries are retried (15-minute interval, up to 3 attempts).

### 8) Date/time semantics
- Treat due date formats carefully:
  - Floating due datetime: local-time representation (without trailing `Z`).
  - Fixed timezone due datetime: RFC3339 UTC (`...Z`) + timezone metadata.
- Normalize all analytics timestamps to UTC in storage, preserve user timezone context for reports.

### 9) Historical analytics windows
- `Tasks Completed By Completion Date`: date range limited to up to 3 months per request.
- `Tasks Completed By Due Date`: date range limited to up to 6 weeks per request.
- For multi-year analytics, backfill in rolling windows and stitch pages with cursor pagination.

## Saved: 10 High-Value Use Cases

1. Throughput Intelligence Dashboard  
Weekly created vs completed vs carryover trends by project/label/priority.

2. Deadline Risk Forecasting  
Risk score tasks likely to slip based on age, due proximity, and completion behavior.

3. Recurring Task Reliability Score  
Detect recurrence drift, postponement patterns, and stale habit loops.

4. Project Health Heatmap  
Find stalled projects/sections by inactivity and overdue density.

5. Priority Calibration Analysis  
Compare assigned priority vs completion latency and recalibrate priority usage.

6. Context-Switch Cost Map  
Analyze completion efficiency by label/context/time block to improve batching.

7. Productivity Rhythm Model  
Model best completion windows by weekday/hour and tune planning around energy.

8. AI Daily Review Assistant  
Auto-generate Top 3, defer/drop candidates, and focused daily execution plan.

9. Meeting-to-Execution Pipeline  
Convert meeting notes into structured tasks/subtasks/labels with human confirmation.

10. Multi-Year Task Knowledge Graph  
Build semantic timeline of commitments and outcomes for strategic retrospectives.

## Implementation Defaults For Future Projects

- Analysis-only projects: `data:read` scope and read-only code path.
- Write automations: separate integration profile and explicit confirmation for mutating actions.
- ETL strategy: cursor pagination + rolling windows + dedupe by stable IDs.
- Reliability: idempotent webhook consumer keyed by `X-Todoist-Delivery-ID`.
