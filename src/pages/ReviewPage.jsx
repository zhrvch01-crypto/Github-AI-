import { useEffect, useState } from 'react'
import { FormError } from '../components/AuthCard'
import { STATUSES, formatHours } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { useDepartments } from '../lib/useDepartments'

const COLUMNS =
  'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, department_id, created_at, ' +
  'author:profiles!use_cases_user_id_fkey(full_name), ' +
  'department:departments!use_cases_department_id_fkey(name)'

const MAX_COMMENT_LENGTH = 500

const selectClass =
  'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 ' +
  'focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200'

// Manager-only: every use case, with status and comment editing.
// RLS lets managers read all rows; the database trigger only lets them change
// status and manager_comment on other people's use cases.
export function ReviewPage() {
  const { departments } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')

  useEffect(() => {
    let active = true
    supabase
      .from('use_cases')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (!active) return
        setUseCases(data ?? [])
        setError(loadError ? `Could not load use cases: ${loadError.message}` : '')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function handleSaved(id, changes) {
    setUseCases((rows) => rows.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  }

  const visible = useCases.filter(
    (row) =>
      (!statusFilter || row.status === statusFilter) && (!departmentFilter || row.department_id === departmentFilter),
  )

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Review use cases</h1>

      <div className="flex flex-wrap items-end gap-4">
        <label className="text-sm font-medium text-slate-700">
          Status
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${selectClass} mt-1 block`}
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Department
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={`${selectClass} mt-1 block`}
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        {!loading && (
          <p className="pb-2 text-sm text-slate-500">
            Showing {visible.length} of {useCases.length}
          </p>
        )}
      </div>

      <FormError message={error} />

      {loading ? (
        <p className="text-slate-500">Loading use cases…</p>
      ) : visible.length === 0 ? (
        <p className="text-slate-500">No use cases match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Use case</th>
                <th className="px-4 py-3 font-medium">Author</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium">AI tool</th>
                <th className="px-4 py-3 text-right font-medium">Hours / week</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Manager comment</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((row) => (
                <ReviewRow key={row.id} row={row} onSaved={handleSaved} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ReviewRow({ row, onSaved }) {
  const [status, setStatus] = useState(row.status)
  const [comment, setComment] = useState(row.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const dirty = status !== row.status || comment.trim() !== (row.manager_comment ?? '')

  async function handleSave() {
    setSaving(true)
    setMessage({ type: '', text: '' })
    // Only status and manager_comment are sent.
    const changes = { status, manager_comment: comment.trim() || null }
    const { data, error } = await supabase
      .from('use_cases')
      .update(changes)
      .eq('id', row.id)
      .select('id, status, manager_comment')
    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: error.message })
    } else if (!data?.length) {
      setMessage({ type: 'error', text: 'Not saved: use case not found.' })
    } else {
      setComment(data[0].manager_comment ?? '')
      onSaved(row.id, data[0])
      setMessage({ type: 'ok', text: 'Saved' })
    }
  }

  return (
    <tr className="align-top">
      <td className="max-w-xs px-4 py-3">
        <div className="font-medium text-slate-900">{row.title}</div>
        <p className="mt-1 line-clamp-3 whitespace-pre-line text-slate-600" title={row.problem}>
          {row.problem}
        </p>
      </td>
      <td className="px-4 py-3 text-slate-700">{row.author?.full_name || '—'}</td>
      <td className="px-4 py-3 text-slate-700">{row.department?.name ?? '—'}</td>
      <td className="px-4 py-3 text-slate-700">{row.ai_tool}</td>
      <td className="px-4 py-3 text-right tabular-nums text-slate-700">{formatHours(row.hours_saved_per_week)}</td>
      <td className="px-4 py-3">
        <select
          aria-label={`Status of ${row.title}`}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={selectClass}
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </td>
      <td className="min-w-56 px-4 py-3">
        <input
          type="text"
          aria-label={`Manager comment on ${row.title}`}
          maxLength={MAX_COMMENT_LENGTH}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Short comment"
          className={`${selectClass} w-full`}
        />
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={handleSave}
          disabled={!dirty || saving}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        {message.text && (
          <p
            role={message.type === 'error' ? 'alert' : 'status'}
            className={`mt-1 text-xs ${message.type === 'error' ? 'text-red-700' : 'text-green-700'}`}
          >
            {message.text}
          </p>
        )}
      </td>
    </tr>
  )
}
