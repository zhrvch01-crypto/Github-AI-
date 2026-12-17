import { useEffect, useState } from 'react'
import { FormError } from '../components/AuthCard'
import {
  DASHBOARD_COLUMNS,
  aiToolUsage,
  countByStatus,
  hoursByDepartmentInUse,
  totalHoursInUse,
} from '../dashboard/metrics'
import { StatCard } from '../dashboard/StatCard'
import { TableCard } from '../dashboard/TableCard'
import { formatHours } from '../lib/constants'
import { supabase } from '../lib/supabase'

// Manager-only overview. Loads all use cases once (RLS lets managers read
// all of them) and computes every card with the pure functions in
// src/dashboard/metrics.js. To add a card, see .claude/skills/new-dashboard-card.
export function DashboardPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    supabase
      .from('use_cases')
      .select(DASHBOARD_COLUMNS)
      .then(({ data, error: loadError }) => {
        if (!active) return
        setRows(data ?? [])
        setError(loadError ? `Could not load dashboard data: ${loadError.message}` : '')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
      <FormError message={error} />

      {loading ? (
        <p className="text-slate-500">Loading dashboard…</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <StatCard
            title="Total hours saved per week"
            value={formatHours(totalHoursInUse(rows))}
            unit="h"
            note="Only use cases with status In use."
          />

          <TableCard
            title="Use cases per status"
            labelHeader="Status"
            valueHeader="Use cases"
            rows={countByStatus(rows)}
          />

          <TableCard
            title="Hours saved per week by department (only In use)"
            labelHeader="Department"
            valueHeader="Hours / week"
            rows={hoursByDepartmentInUse(rows)}
            formatValue={formatHours}
            emptyText="No use cases are In use yet."
          />

          <TableCard
            title="Most used AI tools"
            note="Number of use cases per tool, all statuses."
            labelHeader="AI tool"
            valueHeader="Use cases"
            rows={aiToolUsage(rows)}
          />
        </div>
      )}
    </div>
  )
}
