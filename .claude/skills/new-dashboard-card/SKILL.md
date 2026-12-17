---
name: new-dashboard-card
description: Add a new number, count or small table to the manager Dashboard (/dashboard) following this project's conventions. Use when asked to add a dashboard card, metric, KPI, statistic or breakdown of use cases.
---

# Add a dashboard card

The Dashboard (`src/pages/DashboardPage.jsx`) loads all use cases **once** and
computes every card on the client from those rows. A new card is three small
changes: a metric function, maybe a column, and the card itself.

## Conventions

- **One query only.** Don't add Supabase calls to the dashboard. If the card
  needs a column that isn't loaded yet, add it to `DASHBOARD_COLUMNS` in
  `src/dashboard/metrics.js`. Embeds use explicit foreign key hints, e.g.
  `department:departments!use_cases_department_id_fkey(name)`.
- **Metrics are pure functions** in `src/dashboard/metrics.js`: `(rows) => number`
  for a single number, or `(rows) => [{ label, value }]` for a breakdown. No
  React, no Supabase, no formatting inside them.
- **Sorting:** breakdowns are sorted with the shared `byValueThenLabel` helper
  (highest value first, ties A to Z), unless the order is fixed by meaning, like
  `countByStatus`, which follows `STATUSES`.
- **Fixed lists** (statuses, AI tools) come from `src/lib/constants.js`, never
  retyped. They must match the CHECK constraints in `supabase/migrations/`.
- **Hours** are `hours_saved_per_week` (nullable, treat null as 0 with the
  `hours()` helper) and are shown with `formatHours` from `src/lib/constants.js`.
- **Say what is counted.** If a card only counts some statuses, put it in the
  title or `note`, e.g. "(only In use)". Hour totals count only status
  `In use` unless asked otherwise.
- **Render with the existing cards** from `src/dashboard/`:
  - `StatCard` — `title`, `value`, optional `unit` and `note`.
  - `TableCard` — `title`, optional `note`, `labelHeader`, `valueHeader`, `rows`,
    optional `formatValue` and `emptyText`.
  Only create a new card component if neither fits.
- **Security:** the dashboard is manager-only through `ManagerRoute`, but the
  real protection is RLS. Never add the service_role key or bypass RLS to get
  numbers.

## Steps

1. **Metric.** Add an exported function to `src/dashboard/metrics.js` with a
   one-line comment that says what it counts (and which statuses).
2. **Columns.** If it needs a column that isn't in `DASHBOARD_COLUMNS`, add it.
3. **Card.** In `src/pages/DashboardPage.jsx`, import the function and add a
   `StatCard` or `TableCard` inside the grid, with a clear title, headers and an
   `emptyText` for when there is no data.
4. **Check.** Run `npm run lint` and `npm run build`; both must pass.
5. **Docs.** If the card adds something new to know, update the Dashboard
   section of `CLAUDE.md`.
6. **Commit** on the current `feature/...` branch with a message like
   `Add "<card title>" card to the dashboard`.

## Example

```js
// src/dashboard/metrics.js
// Number of use cases in status "Testing".
export function countTesting(rows) {
  return rows.filter((row) => row.status === 'Testing').length
}
```

```jsx
// src/pages/DashboardPage.jsx, inside the grid
<StatCard title="Use cases in testing" value={countTesting(rows)} />
```
