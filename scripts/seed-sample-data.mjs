// Seeds sample use cases so the dashboard has something to show.
//
//   npm run seed
//
// Uses ONLY the anon key from .env and supabase-js, exactly like the app:
// every insert and update goes through RLS and the database triggers.
// Never put the service_role key in .env — this script refuses to run with it.
//
// What it does:
//   1. Logs in (or signs up) two sample employees.
//   2. As each employee, inserts their sample use cases. Titles that the
//      employee already has are skipped, so the script is safe to run twice.
//   3. Logs in as the demo manager and reviews the use cases that are still
//      'Idea': most become 'In use', some 'Testing', 2 'Rejected', 2 stay 'Idea'.
//      Use cases a manager already reviewed are left alone.
//   4. Prints the totals the dashboard should show.
//
// Manager login: DEMO_MANAGER_EMAIL / DEMO_MANAGER_PASSWORD from .env, or the
// demo account shown on the login page.

import { createClient } from '@supabase/supabase-js'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const envPath = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(envPath)) process.loadEnvFile(envPath)

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY

const MANAGER = {
  email: process.env.DEMO_MANAGER_EMAIL || 'demo.manager@example.com',
  password: process.env.DEMO_MANAGER_PASSWORD || 'DemoManager2026',
}

const EMPLOYEES = [
  { key: 'one', email: 'sample1@test.com', password: 'test1234', fullName: 'Sample Employee One' },
  { key: 'two', email: 'sample2@test.com', password: 'test1234', fullName: 'Sample Employee Two' },
]

// status/comment are applied by the manager in step 3, never by employees.
const USE_CASES = [
  // Sample Employee One
  {
    employee: 'one', department: 'Sales', ai_tool: 'ChatGPT', hours: 4,
    title: 'Draft follow-up emails after sales calls',
    problem: 'Writing a personal follow-up email after every customer call takes 10–15 minutes. ChatGPT drafts it from my call notes and I only adjust the tone.',
    status: 'In use', comment: 'Great time saver. Roll out to the whole sales team.',
  },
  {
    employee: 'one', department: 'Sales', ai_tool: 'Claude', hours: 3,
    title: 'Summarise customer call notes into the CRM',
    problem: 'Call notes are long and unstructured, so the CRM is often out of date. Claude turns them into a short summary with next steps.',
    status: 'In use', comment: 'Approved. Keep checking the summaries before saving them.',
  },
  {
    employee: 'one', department: 'Marketing', ai_tool: 'ChatGPT', hours: 5,
    title: 'Generate first drafts of social media posts',
    problem: 'We post every day on three channels. Starting from a blank page is slow; ChatGPT gives five draft posts per campaign to pick from.',
    status: 'In use', comment: 'Good results. Always follow the brand voice guide.',
  },
  {
    employee: 'one', department: 'Marketing', ai_tool: 'Gemini', hours: 3,
    title: 'Translate campaign copy into German and French',
    problem: 'External translation takes several days per campaign. Gemini gives a first translation that a native speaker then reviews.',
    status: 'Testing', comment: 'Testing together with the agency review before anything is published.',
  },
  {
    employee: 'one', department: 'Finance', ai_tool: 'Copilot', hours: 2,
    title: 'Write Excel formulas for monthly reports',
    problem: 'Complex lookups and nested IFs in the monthly report take a long time to build and debug. Copilot in Excel writes and explains them.',
    status: 'In use', comment: 'Approved for all monthly reports.',
  },
  {
    employee: 'one', department: 'Finance', ai_tool: 'Other', hours: 6,
    title: 'Categorise expense receipts automatically',
    problem: 'Hundreds of receipts are sorted into cost categories by hand every month. A receipt-scanning AI app could do this automatically.',
    status: 'Rejected', comment: 'Rejected: receipts contain personal data and this tool is not approved by IT.',
  },
  {
    employee: 'one', department: 'IT', ai_tool: 'Claude', hours: 8,
    title: 'Answer common IT helpdesk questions',
    problem: 'Most helpdesk tickets are the same questions (VPN, printers, passwords). Claude drafts answers from our knowledge base articles.',
    status: 'In use', comment: 'Biggest time saver so far. Keep the knowledge base up to date.',
  },
  {
    employee: 'one', department: 'IT', ai_tool: 'Copilot', hours: 2,
    title: 'Generate meeting minutes from Teams recordings',
    problem: 'Nobody wants to take minutes in project meetings. Copilot in Teams could write them from the recording.',
    status: 'Idea', comment: null,
  },

  // Sample Employee Two
  {
    employee: 'two', department: 'HR', ai_tool: 'ChatGPT', hours: 3,
    title: 'Write job descriptions from a role template',
    problem: 'Every new vacancy needs a job description. ChatGPT fills our template from the hiring manager\'s bullet points.',
    status: 'In use', comment: 'Approved. HR checks every text for inclusive language.',
  },
  {
    employee: 'two', department: 'HR', ai_tool: 'Claude', hours: 5,
    title: 'Screen CVs against job requirements',
    problem: 'Large numbers of applications per vacancy. Claude could compare each CV with the requirements and give a short summary.',
    status: 'Rejected', comment: 'Rejected: automated CV screening needs a legal and works council review first.',
  },
  {
    employee: 'two', department: 'HR', ai_tool: 'Gemini', hours: 2,
    title: 'Draft onboarding checklists for new hires',
    problem: 'Each team writes its own onboarding checklist. Gemini creates a first version from the role and team.',
    status: 'In use', comment: 'Useful. Share the best checklists as templates.',
  },
  {
    employee: 'two', department: 'IT', ai_tool: 'Copilot', hours: 7,
    title: 'Explain error messages and suggest fixes',
    problem: 'Developers lose time searching for the meaning of build and runtime errors. GitHub Copilot explains them and suggests a fix.',
    status: 'In use', comment: 'Approved for all developers.',
  },
  {
    employee: 'two', department: 'IT', ai_tool: 'Claude', hours: 4,
    title: 'Write SQL queries for ad-hoc reports',
    problem: 'Business teams ask IT for one-off reports. Claude writes the SQL from a plain-language question.',
    status: 'Testing', comment: 'Testing on a read-only copy of the data only.',
  },
  {
    employee: 'two', department: 'Marketing', ai_tool: 'Gemini', hours: 2,
    title: 'Summarise competitor news each week',
    problem: 'Reading competitor websites and news every week takes hours. Gemini summarises the most important changes.',
    status: 'Testing', comment: 'Promising. Always check the sources for accuracy.',
  },
  {
    employee: 'two', department: 'Finance', ai_tool: 'ChatGPT', hours: 3,
    title: 'Prepare budget variance commentary',
    problem: 'Every month we explain the differences between budget and actuals. ChatGPT could draft the commentary from the numbers.',
    status: 'Idea', comment: null,
  },
  {
    employee: 'two', department: 'Sales', ai_tool: 'Other', hours: 1,
    title: 'Create quiz questions for sales training',
    problem: 'Sales training needs short quizzes per product. An AI quiz tool creates questions from the product sheets.',
    status: 'In use', comment: 'Nice for onboarding new sales staff.',
  },
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fail(message) {
  console.error(`\n✖ ${message}`)
  process.exit(1)
}

function checkAnonKey(key) {
  if (!SUPABASE_URL || !key) {
    fail('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env.')
  }
  // Refuse anything that is not the public anon / publishable key.
  if (key.startsWith('sb_secret_')) fail('This is a secret key. Use the anon (publishable) key only.')
  const parts = key.split('.')
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'))
      if (payload.role !== 'anon') fail(`The key in VITE_SUPABASE_ANON_KEY has role "${payload.role}". Use the anon key only.`)
    } catch {
      // Not a JWT we can read; the database rules still apply.
    }
  }
}

// One client per user, nothing stored on disk.
function newClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

// Logs in; if the account does not exist yet, signs it up.
async function logInOrSignUp({ email, password, fullName }) {
  const client = newClient()
  const login = await client.auth.signInWithPassword({ email, password })
  if (!login.error) return { client, user: login.data.user, created: false }

  if (login.error.code !== 'invalid_credentials' || !fullName) {
    fail(`Could not log in as ${email}: ${login.error.message}`)
  }

  const signup = await client.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
  if (signup.error) fail(`Could not sign up ${email}: ${signup.error.message}`)
  if (!signup.data.session) {
    fail(`${email} was created but has no session. Turn off "Confirm email" in Supabase Auth and run again.`)
  }
  return { client, user: signup.data.user, created: true }
}

const round1 = (n) => Math.round(n * 10) / 10

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

checkAnonKey(SUPABASE_ANON_KEY)
console.log(`Supabase: ${new URL(SUPABASE_URL).host} (anon key)\n`)

// 1 + 2. Employees and their use cases
const sampleUserIds = []
let departmentIds = null
let insertedTotal = 0
let skippedTotal = 0

for (const employee of EMPLOYEES) {
  const { client, user, created } = await logInOrSignUp(employee)
  sampleUserIds.push(user.id)
  console.log(`${created ? 'Signed up' : 'Logged in as'} ${employee.email} (${employee.fullName})`)

  if (!departmentIds) {
    const { data, error } = await client.from('departments').select('id, name')
    if (error) fail(`Could not load departments: ${error.message}`)
    departmentIds = new Map(data.map((d) => [d.name, d.id]))
  }

  const { data: existing, error: existingError } = await client
    .from('use_cases')
    .select('title')
    .eq('user_id', user.id)
  if (existingError) fail(`Could not read use cases of ${employee.email}: ${existingError.message}`)
  const existingTitles = new Set(existing.map((row) => row.title))

  for (const useCase of USE_CASES.filter((u) => u.employee === employee.key)) {
    if (existingTitles.has(useCase.title)) {
      skippedTotal++
      console.log(`  - skipped (exists): ${useCase.title}`)
      continue
    }
    const departmentId = departmentIds.get(useCase.department)
    if (!departmentId) fail(`Department "${useCase.department}" not found in the departments table.`)

    // Like the app: no status, manager_comment or user_id. The database
    // sets status 'Idea' and user_id = the logged-in employee.
    const { error } = await client.from('use_cases').insert({
      title: useCase.title,
      problem: useCase.problem,
      ai_tool: useCase.ai_tool,
      department_id: departmentId,
      hours_saved_per_week: useCase.hours,
    })
    if (error) fail(`Could not insert "${useCase.title}": ${error.message}`)
    insertedTotal++
    console.log(`  + inserted: ${useCase.title}`)
  }

  await client.auth.signOut()
}

// 3. Manager review
const manager = await logInOrSignUp({ email: MANAGER.email, password: MANAGER.password })
console.log(`\nLogged in as manager ${MANAGER.email}`)

const { data: managerProfile, error: profileError } = await manager.client
  .from('profiles')
  .select('role')
  .eq('id', manager.user.id)
  .maybeSingle()
if (profileError) fail(`Could not read the manager profile: ${profileError.message}`)
if (managerProfile?.role !== 'manager') {
  fail(
    `${MANAGER.email} does not have role 'manager'. Run this in the Supabase SQL editor, then run the seed again:\n\n` +
      `  update public.profiles set role = 'manager'\n` +
      `  where id = (select id from auth.users where email = '${MANAGER.email}');`,
  )
}

const { data: sampleRows, error: sampleError } = await manager.client
  .from('use_cases')
  .select('id, title, status')
  .in('user_id', sampleUserIds)
if (sampleError) fail(`Could not read sample use cases: ${sampleError.message}`)

let reviewedTotal = 0
for (const useCase of USE_CASES) {
  const row = sampleRows.find((r) => r.title === useCase.title)
  if (!row) fail(`Sample use case "${useCase.title}" not found.`)
  if (useCase.status === 'Idea') continue
  if (row.status !== 'Idea') continue // already reviewed: leave it alone

  // Like the Review page: only status and manager_comment.
  const { data, error } = await manager.client
    .from('use_cases')
    .update({ status: useCase.status, manager_comment: useCase.comment })
    .eq('id', row.id)
    .select('id')
  if (error) fail(`Could not review "${useCase.title}": ${error.message}`)
  if (!data.length) fail(`Could not review "${useCase.title}": no row was updated.`)
  reviewedTotal++
  console.log(`  ✓ ${useCase.status.padEnd(8)} ${useCase.title}`)
}

console.log(
  `\nDone: ${insertedTotal} inserted, ${skippedTotal} skipped (already there), ${reviewedTotal} reviewed by the manager.`,
)

// 4. What the dashboard should show (same rules as src/dashboard/metrics.js),
// over ALL use cases the manager can see, not only the samples.
const { data: allRows, error: allError } = await manager.client
  .from('use_cases')
  .select('status, ai_tool, hours_saved_per_week, department:departments!use_cases_department_id_fkey(name)')
if (allError) fail(`Could not load totals: ${allError.message}`)
await manager.client.auth.signOut()

const inUse = allRows.filter((r) => r.status === 'In use')
const hours = (r) => Number(r.hours_saved_per_week ?? 0)
const byValueThenLabel = (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])

const perStatus = Object.fromEntries(
  ['Idea', 'Testing', 'In use', 'Rejected'].map((s) => [s, allRows.filter((r) => r.status === s).length]),
)
const perDepartment = {}
for (const r of inUse) {
  const name = r.department?.name ?? 'Unknown'
  perDepartment[name] = round1((perDepartment[name] ?? 0) + hours(r))
}
const perTool = Object.fromEntries(
  ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
    .map((t) => [t, allRows.filter((r) => r.ai_tool === t).length])
    .sort(byValueThenLabel),
)

console.log(`\nDashboard should show (${allRows.length} use cases in total):`)
console.log(`  Total hours saved per week (only In use): ${round1(inUse.reduce((s, r) => s + hours(r), 0))} h`)
console.log('\n  Use cases per status:')
console.table(perStatus)
console.log('  Hours saved per week by department (only In use):')
console.table(Object.fromEntries(Object.entries(perDepartment).sort(byValueThenLabel)))
console.log('  Most used AI tools:')
console.table(perTool)
