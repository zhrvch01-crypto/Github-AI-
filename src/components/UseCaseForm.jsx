import { useState } from 'react'
import { AI_TOOLS } from '../lib/constants'
import { EMPTY_USE_CASE, MAX_HOURS, toPayload, validate } from '../lib/useCaseForm'
import { FormError, inputClass } from './AuthCard'

// Create / edit form for a use case.
// onSubmit(payload) must return a promise that resolves to an error message
// ('' on success).
export function UseCaseForm({ initialValues = EMPTY_USE_CASE, departments, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValues)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const problem = validate(values)
    setError(problem)
    if (problem) return

    setSaving(true)
    const saveError = await onSubmit(toPayload(values))
    setSaving(false)
    if (saveError) {
      setError(saveError)
    } else if (!onCancel) {
      setValues(EMPTY_USE_CASE) // create form: clear for the next one
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormError message={error} />

      <label className="block text-sm font-medium text-slate-700">
        Title <span className="text-red-600">*</span>
        <input type="text" required maxLength={200} value={values.title} onChange={update('title')} className={inputClass} />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Problem <span className="text-red-600">*</span>
        <textarea required rows={4} value={values.problem} onChange={update('problem')} className={inputClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">
          AI tool <span className="text-red-600">*</span>
          <select required value={values.ai_tool} onChange={update('ai_tool')} className={inputClass}>
            <option value="">Choose…</option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Department <span className="text-red-600">*</span>
          <select required value={values.department_id} onChange={update('department_id')} className={inputClass}>
            <option value="">Choose…</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Hours saved per week
          <input
            type="number"
            min={0}
            max={MAX_HOURS}
            step={0.5}
            value={values.hours_saved_per_week}
            onChange={update('hours_saved_per_week')}
            className={inputClass}
          />
        </label>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
