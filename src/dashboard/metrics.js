// Pure functions that turn dashboard rows into numbers for the cards.
// Each takes the rows loaded by DashboardPage (see DASHBOARD_COLUMNS) and
// returns either a number (for StatCard) or [{ label, value }] (for TableCard).
// No Supabase calls here, so every metric is easy to read and test.
import { AI_TOOLS, STATUSES } from '../lib/constants'

export const DASHBOARD_COLUMNS =
  'id, status, ai_tool, hours_saved_per_week, ' + 'department:departments!use_cases_department_id_fkey(name)'

const IN_USE = 'In use'

function hours(row) {
  return Number(row.hours_saved_per_week ?? 0)
}

// Sorts [{ label, value }] by value (high to low), then label (A to Z).
function byValueThenLabel(a, b) {
  return b.value - a.value || a.label.localeCompare(b.label)
}

// Total hours saved per week, counting only use cases with status "In use".
export function totalHoursInUse(rows) {
  return rows.filter((row) => row.status === IN_USE).reduce((sum, row) => sum + hours(row), 0)
}

// Number of use cases per status, in the fixed status order, including zeros.
export function countByStatus(rows) {
  return STATUSES.map((status) => ({
    label: status,
    value: rows.filter((row) => row.status === status).length,
  }))
}

// Hours saved per week per department, counting only status "In use".
// Departments without any "In use" use case are left out.
export function hoursByDepartmentInUse(rows) {
  const totals = new Map()
  for (const row of rows) {
    if (row.status !== IN_USE) continue
    const name = row.department?.name ?? 'Unknown'
    totals.set(name, (totals.get(name) ?? 0) + hours(row))
  }
  return [...totals].map(([label, value]) => ({ label, value })).sort(byValueThenLabel)
}

// Number of use cases per AI tool, all statuses, most used first.
// Every tool is listed, including tools with zero use cases.
export function aiToolUsage(rows) {
  return AI_TOOLS.map((tool) => ({
    label: tool,
    value: rows.filter((row) => row.ai_tool === tool).length,
  })).sort(byValueThenLabel)
}
