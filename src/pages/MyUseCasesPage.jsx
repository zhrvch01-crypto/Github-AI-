import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { FormError } from '../components/AuthCard'
import { StatusBadge } from '../components/StatusBadge'
import { UseCaseForm } from '../components/UseCaseForm'
import { toFormValues } from '../lib/useCaseForm'
import { formatHours } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { useDepartments } from '../lib/useDepartments'

const COLUMNS =
  'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, department_id, created_at, ' +
  'department:departments!use_cases_department_id_fkey(name)'

// The logged-in user's own use cases. Never sends status or manager_comment.
export function MyUseCasesPage() {
  const { user } = useAuth()
  const { departments, error: departmentsError } = useDepartments()

  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let active = true
    supabase
      .from('use_cases')
      .select(COLUMNS)
      // Managers can read every use case, so always filter on the owner.
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (!active) return
        setUseCases(data ?? [])
        setError(loadError ? `Could not load your use cases: ${loadError.message}` : '')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user.id, reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  async function createUseCase(payload) {
    // No status, manager_comment or user_id: the database fills in
    // status 'Idea', an empty comment and the logged-in user.
    const { error: insertError } = await supabase.from('use_cases').insert(payload)
    if (insertError) return `Could not save: ${insertError.message}`
    reload()
    return ''
  }

  async function updateUseCase(id, payload) {
    const { data, error: updateError } = await supabase.from('use_cases').update(payload).eq('id', id).select('id')
    if (updateError) return `Could not save: ${updateError.message}`
    if (!data?.length) return 'Could not save: this use case was not found or is not yours.'
    setEditingId(null)
    reload()
    return ''
  }

  async function deleteUseCase(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setDeletingId(useCase.id)
    const { data, error: deleteError } = await supabase.from('use_cases').delete().eq('id', useCase.id).select('id')
    setDeletingId(null)
    if (deleteError) {
      setError(`Could not delete: ${deleteError.message}`)
    } else if (!data?.length) {
      setError('Could not delete: this use case was not found or is not yours.')
    } else {
      setError('')
      reload()
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-slate-900">My use cases</h1>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">New use case</h2>
        <FormError message={departmentsError} />
        <UseCaseForm departments={departments} submitLabel="Add use case" onSubmit={createUseCase} />
      </section>

      <section className="space-y-4">
        <FormError message={error} />

        {loading ? (
          <p className="text-slate-500">Loading your use cases…</p>
        ) : useCases.length === 0 ? (
          <p className="text-slate-500">You have no use cases yet. Add your first one above.</p>
        ) : (
          useCases.map((useCase) =>
            editingId === useCase.id ? (
              <article key={useCase.id} className="rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Edit use case</h2>
                <UseCaseForm
                  initialValues={toFormValues(useCase)}
                  departments={departments}
                  submitLabel="Save changes"
                  onSubmit={(payload) => updateUseCase(useCase.id, payload)}
                  onCancel={() => setEditingId(null)}
                />
              </article>
            ) : (
              <article key={useCase.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-900">{useCase.title}</h2>
                  <StatusBadge status={useCase.status} />
                </div>
                <p className="mt-2 whitespace-pre-line text-slate-700">{useCase.problem}</p>

                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">AI tool</dt>
                    <dd className="font-medium text-slate-900">{useCase.ai_tool}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Hours saved per week</dt>
                    <dd className="font-medium text-slate-900">{formatHours(useCase.hours_saved_per_week)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Department</dt>
                    <dd className="font-medium text-slate-900">{useCase.department?.name ?? '—'}</dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-md bg-slate-50 p-3 text-sm">
                  <span className="text-slate-500">Manager comment: </span>
                  <span className="text-slate-900">{useCase.manager_comment || 'No comment yet.'}</span>
                </div>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingId(useCase.id)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteUseCase(useCase)}
                    disabled={deletingId === useCase.id}
                    className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    {deletingId === useCase.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </article>
            ),
          )
        )}
      </section>
    </div>
  )
}
