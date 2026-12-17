// Helpers for UseCaseForm: empty values, row -> form values, form -> payload, validation.

export const MAX_HOURS = 9999.9 // hours_saved_per_week is numeric(5,1)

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
export function toPayload(values) {
  const hours = String(values.hours_saved_per_week).trim()
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.ai_tool,
    department_id: values.department_id,
    hours_saved_per_week: hours === '' ? null : Number(hours),
  }
}

// Returns an error message, or '' when the values are valid.
export function validate(values) {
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
