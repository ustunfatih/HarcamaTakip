# Todoist Analytics Dashboard Starter Spec

Last updated: 2026-02-07  
Related docs:
- `docs/todoist-mcp-playbook.md`
- https://developer.todoist.com/api/v1/

## Goal
- Define an implementation-ready dashboard spec for a long-time Todoist user, based on the 10 prioritized use cases.
- Start with a read-only analytics MVP using current MCP/API setup (`data:read`) and preserve a path to future write automations.

## Assumptions / Constraints
- Current auth scope is read-only (`data:read`), so this spec focuses on analytics, insights, and recommendations.
- Multi-year history is expected, so ingestion must support rolling backfills and cursor-based pagination.
- We must follow Todoist API v1 guidance on pagination, limits, error handling, timezone semantics, and webhook security.
- This spec is product-agnostic and can be implemented in this repo or extracted into a dedicated Todoist analytics project.

## Research (Current State)
- Existing reference doc with 10 use cases and API compliance checklist:
  - `docs/todoist-mcp-playbook.md`
- Existing MCP connection status:
  - Todoist MCP configured in Codex (`https://ai.todoist.net/mcp`)
  - OAuth completed with `data:read`

## Analysis

### Options
1. Monolithic single-page dashboard (fastest to prototype, weak scalability)
2. Multi-page analytics product with shared filters and drill-through (balanced)
3. Full warehouse-first BI program before UX (best long-term rigor, slower initial value)

### Decision
- Chosen: Option 2 (multi-page analytics with strong shared filter and metric contracts).
- Why: It gives quick user value while keeping data/metric foundations reusable for deeper analysis and future automations.

### Risks / Edge Cases
- Historical window constraints on completed-task endpoints can cause incomplete backfills if chunking is wrong.
- Floating vs fixed timezone due dates can distort overdue and punctuality metrics unless normalized carefully.
- Activity/event pagination can produce duplicates or misses during concurrent updates if idempotency is weak.
- Scope upgrades (`data:read_write`) can introduce accidental mutation risk if not separated by role/environment.

### Open Questions
- None blocking for a starter spec. Implementation can begin with defaults below.

## Product Scope

### Use Cases Included in MVP
1. Throughput Intelligence Dashboard
2. Deadline Risk Forecasting
3. Recurring Task Reliability
4. Project Health Heatmap
5. Priority Calibration
6. Productivity Rhythm Model

### Use Cases Deferred to Phase 2
1. Context-Switch Cost Map (needs richer duration/context signals)
2. AI Daily Review Assistant (needs recommendation UX + optional write path)
3. Meeting-to-Execution Pipeline (needs external notes ingestion)
4. Multi-Year Knowledge Graph (semantic layer + graph exploration UI)

## Information Architecture

### Navigation
1. `/overview`
2. `/throughput`
3. `/flow`
4. `/projects`
5. `/planning`
6. `/alerts`

### Page Definitions (Starter)

#### 1) `/overview`
- KPI tiles: `completion_rate`, `overdue_rate`, `wip`, `median_cycle_time_hours`
- `daily_output_trend` (line)
- `due_risk_breakdown` (stacked bar)
- `focus_heatmap` (weekday x hour)
- `risk_tasks_table` (drill-through list)

#### 2) `/throughput`
- `completion_rate_trend` (line)
- `tasks_completed_by_weekday` (bar)
- `cycle_time_distribution` (histogram)
- `reschedule_ratio_trend` (line)

#### 3) `/flow`
- `cumulative_flow_due_state` (area)
- `task_age_buckets` (bar)
- `stale_tasks_by_project` (table)
- `wip_vs_throughput` (combo)

#### 4) `/projects`
- `project_health_scatter` (scatter)
- `label_pareto` (bar/pareto)
- `priority_completion_matrix` (heatmap)
- `overdue_by_project` (bar)

#### 5) `/planning`
- `due_vs_capacity_forecast` (line + confidence band)
- `due_date_accuracy` (line)
- `recurring_adherence` (line)
- `next_14d_risk_list` (table)

#### 6) `/alerts`
- `active_alerts_table`
- `alert_incidents_trend`
- `rule_hit_rate`
- `channel_delivery_status`

## Global Filters (Shared Across All Pages)
- `date_range`: `7d`, `30d`, `90d`, `ytd`, custom
- `project_ids`: multi-select + include archived toggle
- `labels`: include/exclude with NOT logic
- `priority`: `P1..P4`
- `due_state`: `overdue`, `today`, `upcoming`, `no_due`
- `recurring_only`: boolean
- `section_names`: multi-select
- `assignee_ids`: multi-select
- `timezone`: single-select (default user timezone)

## Interaction Patterns
- Cross-filter by clicking chart marks.
- Drill-through from every chart to task table with deep link to Todoist item/project.
- Compare mode (`current vs previous period`) on all time-series charts.
- Saved views per filter state.
- Explain panel for anomaly markers and metric drivers.
- Export per chart (CSV/PNG) + scheduled digest (PDF/email).

## Data Model and Contracts

### Core Entities
- `projects`
- `tasks`
- `labels`
- `users`
- `task_events` (normalized event stream)
- `daily_snapshots` (pre-aggregated metrics)

### Suggested Event Fact Table (`task_events`)
- `event_id` (PK)
- `event_type` (`created`, `updated`, `completed`, `postponed`, `reopened`, `recurrence_fire`)
- `event_time_utc`
- `task_id`
- `project_id`
- `section_id`
- `assignee_id`
- `priority`
- `label_ids` (array or bridge table)
- `due_datetime_raw`
- `due_timezone`
- `due_type` (`floating`, `fixed`)
- `created_at`
- `updated_at`
- `completed_at`
- `recurrence_pattern`
- `source` (`api`, `webhook`, `backfill`)
- `raw_payload_json`

### Aggregates
- `daily_snapshots`
  - Keys: `snapshot_date`, `scope_type`, `scope_id`, `metric_code`
  - Value columns: `metric_value_num`, `metric_value_json`
- `weekly_snapshots` / `monthly_snapshots` for faster multi-year views

## Metric Dictionary (MVP)

1. `completion_rate`
- Formula: `completed_tasks / (completed_tasks + overdue_open_tasks)`

2. `overdue_rate`
- Formula: `overdue_open_tasks / open_tasks`

3. `cycle_time_hours`
- Formula: `completed_at - created_at` (hours)

4. `wip`
- Formula: count of open active tasks in filter scope

5. `reschedule_ratio`
- Formula: `rescheduled_events / tasks_with_due_date`

6. `due_date_accuracy`
- Formula: `completed_on_or_before_due / completed_with_due`

7. `recurring_adherence`
- Formula: `on_time_recurring_completions / due_recurring_instances`

8. `risk_score` (task-level)
- Suggested weighted model:
  - age pressure: `age_days / max(1, days_to_due_or_overdue_abs)`
  - history signal: prior postponements + prior overdue behavior
  - backlog signal: project overdue density

## Alerting Spec (Starter)

### Rule Format
- `scope + metric + condition + window + cooldown + channels + severity`

### Starter Rules
1. `throughput_drop_warning`
- Trigger: 7d completions < 28d baseline by 25% for 2 consecutive days

2. `overdue_spike_critical`
- Trigger: overdue rate > 20% and open tasks > 25

3. `stale_p1_critical`
- Trigger: any P1 task age > 72h without meaningful progress event

4. `recurrence_break_warning`
- Trigger: recurring adherence < 80% in trailing 14d

### Delivery
- In-app inbox (mandatory)
- Optional email digest / webhook
- Cooldowns: warning 24h, critical 6h
- Lifecycle: `open -> acknowledged -> resolved -> muted`

## Ingestion and Sync Strategy

### Backfill
- Completed-by-completion-date: request in <=3 month windows.
- Completed-by-due-date: request in <=6 week windows.
- Use cursor pagination for each window until `next_cursor` is empty.
- Deduplicate by stable task/event identifiers.

### Incremental Updates
- Preferred: webhook + periodic reconciliation job.
- Verify webhook signature via `X-Todoist-Hmac-SHA256` and app `client_secret`.
- Use `X-Todoist-Delivery-ID` for idempotency.

### Reliability
- Retry with backoff on `429` and honor `retry_after` when available.
- Log raw error contract fields for observability: `error_code`, `error_tag`, `http_code`.

## API / Service Layer (Suggested)

### Read APIs
- `GET /analytics/overview`
- `GET /analytics/throughput`
- `GET /analytics/flow`
- `GET /analytics/projects`
- `GET /analytics/planning`
- `GET /analytics/chart/{chart_id}`
- `GET /analytics/tasks` (drill-through rows)

### Alerts APIs
- `GET /alerts`
- `POST /alerts/rules`
- `POST /alerts/{alert_id}/ack`
- `POST /alerts/{alert_id}/mute`

## Performance Targets
- p95 page load: < 2.5s
- p95 chart query: < 800ms (using pre-aggregates and cache)
- Daily refresh completeness: > 99.5%

## Phased Delivery Plan

1. Phase 0: Data foundation
- Build ingestion/backfill jobs and normalized event model
- Validate date/time normalization and dedupe

2. Phase 1: MVP dashboard
- Implement `/overview`, `/throughput`, `/projects`
- Add shared filter bar and drill-through task table

3. Phase 2: Planning + alerts
- Implement `/planning`, `/alerts`
- Add forecast and risk rule engine

4. Phase 3: Advanced intelligence
- Add context-switch analysis
- Add AI daily review assistant
- Add knowledge graph exploration

## Acceptance Criteria (MVP)
- User can filter and inspect multi-year trends by project/label/priority.
- User can identify high-risk tasks/projects via explicit risk indicators.
- User can evaluate recurring-task reliability and due-date accuracy.
- User can drill from any chart to concrete task lists.
- User can receive at least 3 useful alert types with acknowledgment flow.
