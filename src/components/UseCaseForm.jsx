import { useState } from 'react'
import { AI_TOOLS } from '../lib/constants'
import { FormError, inputClass } from './AuthCard'

const MAX_HOURS = 9999.9 // hours_saved_per_week is numeric(5,1)

export const EMPTY_USE_CASE = {
  title: '',
  problem: '',
  ai_tool: '',
  department_id: '',
  hours_saved_per_week: '',
}

// Turns a use case row into form values (all strings).
export function toFormValues(useCase) {
  return {
    title: useCase.title ?? '',
    problem: useCase.problem ?? '',
    ai_tool: useCase.ai_tool ?? '',
    department_id: useCase.department_id ?? '',
    hours_saved_per_week: useCase.hours_saved_per_week ?? '',
  }
}

// The only columns an employee screen may send. status and manager_comment
// are deliberately not here: they are set by the database default and by
// managers on the Review page.
function toPayload(values) {
  const hours = String(values.hours_saved_per_week).trim()
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.ai_tool,
    department_id: values.department_id,
    hours_saved_per_week: hours === '' ? null : Number(hours),
  }
}

function validate(values) {
  if (!values.title.trim()) return 'Please enter a title.'
  if (!values.problem.trim()) return 'Please describe the problem.'
  if (!values.ai_tool) return 'Please choose an AI tool.'
  if (!values.department_id) return 'Please choose a department.'
  const hours = String(values.hours_saved_per_week).trim()
  if (hours !== '') {
    const number = Number(hours)
    if (Number.isNaN(number) || number < 0) return 'Hours saved per week must be 0 or more.'
    if (number > MAX_HOURS) return `Hours saved per week can be at most ${MAX_HOURS}.`
  }
  return ''
}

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
