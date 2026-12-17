// Must match the CHECK constraints in supabase/migrations.
export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const REPO_URL = 'https://github.com/zhrvch01-crypto/Github-AI-'

const hoursFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

// 2 → "2", 2.5 → "2.5", null → "—"
export function formatHours(value) {
  if (value === null || value === undefined || value === '') return '—'
  return hoursFormat.format(Number(value))
}
