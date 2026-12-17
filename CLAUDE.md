# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Stack

- **Vite**: dev server and build tool
- **React**: UI library (JavaScript/JSX, no TypeScript)
- **Tailwind CSS v4**: styling, loaded through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`; `src/index.css` contains `@import "tailwindcss";`
- **supabase-js**: database, auth and API client
- **react-router-dom**: client-side routing (`BrowserRouter`)
- **Netlify**: hosting. `public/_redirects` (`/* /index.html 200`) sends every route to the SPA.

## Folder structure

```
.
├── public/
│   ├── _redirects        # Netlify SPA fallback
│   └── favicon.svg
├── .claude/
│   └── skills/
│       └── new-dashboard-card/SKILL.md  # how to add a dashboard number (conventions + steps)
├── src/
│   ├── auth/
│   │   ├── AuthContext.js      # React context for session and profile
│   │   ├── AuthProvider.jsx    # loads the session and profile, follows auth changes, exposes `loading`
│   │   ├── useAuth.js          # hook: { session, user, profile, isManager, loading }
│   │   ├── ProtectedRoute.jsx  # logged-in only; visitors go to /login
│   │   ├── GuestRoute.jsx      # logged-out only; users go to /my-use-cases
│   │   ├── ManagerRoute.jsx    # managers only; others go to /my-use-cases
│   │   └── authErrors.js       # Supabase Auth errors → readable messages
│   ├── components/
│   │   ├── AppLayout.jsx       # logged-in layout: TopNav + page
│   │   ├── TopNav.jsx          # My use cases, Review + Dashboard (managers only), Log out
│   │   ├── Footer.jsx          # GitHub link, shown on every page
│   │   ├── AuthCard.jsx        # card layout, error box and form styles for auth pages
│   │   ├── UseCaseForm.jsx     # create / edit form for a use case
│   │   ├── StatusBadge.jsx     # coloured status label
│   │   └── FullPageLoader.jsx  # spinner shown while the session is checked
│   ├── dashboard/
│   │   ├── metrics.js          # DASHBOARD_COLUMNS + pure functions rows → numbers
│   │   ├── StatCard.jsx        # one big number
│   │   └── TableCard.jsx       # label / value table
│   ├── lib/
│   │   ├── supabase.js         # shared Supabase client (anon key from env)
│   │   ├── constants.js        # STATUSES, AI_TOOLS, REPO_URL, formatHours()
│   │   ├── useCaseForm.js      # form helpers: toPayload() whitelists the columns employees may send
│   │   └── useDepartments.js   # hook: loads departments for dropdowns (works before login)
│   ├── pages/
│   │   ├── LoginPage.jsx       # /login (demo manager constants at the top of the file)
│   │   ├── SignupPage.jsx      # /signup
│   │   ├── MyUseCasesPage.jsx  # /my-use-cases
│   │   ├── ReviewPage.jsx      # /review
│   │   └── DashboardPage.jsx   # /dashboard
│   ├── App.jsx                 # routes, footer
│   ├── index.css               # Tailwind entry
│   └── main.jsx                # React entry point
├── scripts/
│   └── seed-sample-data.mjs    # `npm run seed`: sample employees + 16 sample use cases (anon key only)
├── supabase/
│   └── migrations/             # SQL migrations: tables, RLS policies, triggers, seed data
├── .env.example                # env variable names, no values
├── index.html
├── vite.config.js
└── package.json
```

## Routes

| path | who | what |
|---|---|---|
| `/login` | logged-out only | email + password login, demo manager account; logged-in users are redirected to `/my-use-cases` |
| `/signup` | logged-out only | full name, department (required dropdown), email, password; logged-in users are redirected to `/my-use-cases` |
| `/my-use-cases` | logged-in | the user's own use cases: list (newest first), create, edit, delete; visitors are redirected to `/login` |
| `/review` | managers | all use cases with author and department, filters by status and department, edit status and comment |
| `/dashboard` | managers | total hours (In use), use cases per status, hours by department (In use), most used AI tools |
| anything else | everyone | redirected to `/my-use-cases` (and from there to `/login` if logged out) |

Non-managers who open `/review` or `/dashboard` are redirected to `/my-use-cases`. Logged-in pages share `TopNav`; every page has the `Footer`.

## Use cases in the app

- **Employee screens never send `status` or `manager_comment`.** Inserts and updates from `/my-use-cases` go through `toPayload()` in `src/lib/useCaseForm.js`, which only sends `title`, `problem`, `ai_tool`, `department_id` and `hours_saved_per_week`. Inserts send no `user_id` either; the database fills in `auth.uid()` and status `Idea`.
- `/my-use-cases` always filters on `user_id`, because managers can read every use case through RLS.
- The Review page updates send only `status` and `manager_comment` (empty comment → `null`).
- Embeds use explicit foreign key hints: `profiles!use_cases_user_id_fkey(full_name)`, `departments!use_cases_department_id_fkey(name)`.
- Updates and deletes add `.select('id')` so that a change blocked by RLS (0 rows) shows an error instead of failing silently.
- `STATUSES` and `AI_TOOLS` in `src/lib/constants.js` must match the CHECK constraints in the migration.

## Dashboard

- `DashboardPage` loads all use cases once (`DASHBOARD_COLUMNS`) and computes every card on the client with the pure functions in `src/dashboard/metrics.js`, rendered with `StatCard` or `TableCard`.
- Hour totals count only status `In use`, and the card label says so. "Most used AI tools" counts all statuses and lists every tool.
- To add a card, follow `.claude/skills/new-dashboard-card/SKILL.md`.

## Authentication

- Supabase Auth with email and password. Email confirmation is turned off, so sign-up logs the user in immediately.
- Sign-up sends `options.data.full_name` and `options.data.department_id` (required dropdown). The `handle_new_user()` trigger saves them to `profiles.full_name` and `profiles.department_id`, always with role `employee`. Sign-up data comes from the browser, so `department_id` is only saved if it is a valid uuid of an existing department; otherwise it is `NULL`. Any `role` in the sign-up data is ignored.
- After login or sign-up, `GuestRoute` does the redirect to `/my-use-cases`; the pages don't navigate themselves.
- `AuthProvider` also loads the user's profile (`full_name`, `role`, `department_id`). `isManager` is `profile.role === 'manager'`.
- While `loading` is true (session or profile not loaded yet) the route guards show `FullPageLoader`, so a refresh never flashes the login page or the wrong nav links.
- Route guards and `isManager` only control what the browser shows. Data access is protected by RLS and triggers in the database.
- Demo manager account: `demo.manager@example.com` / `DemoManager2026`, constants at the top of `src/pages/LoginPage.jsx`. The account must exist in Supabase Auth with role `manager` in `profiles`. They end up in the public bundle, so only use a throwaway demo account.

## Database (Supabase)

The schema is defined in `supabase/migrations/`. Change the database only through a new migration file, never by editing an applied one.

Migrations, in the order they must be applied:

1. `20261217180000_create_database_schema.sql`: tables, RLS policies, triggers, `is_manager()`, seed departments.
2. `20261217200000_signup_department.sql`: logged-out visitors can read `departments`; `handle_new_user()` also saves a valid `department_id` from the sign-up data.

### `departments`

| column | type | notes |
|---|---|---|
| `id` | uuid, PK | `gen_random_uuid()` |
| `name` | text, not null, unique | not empty |
| `created_at` | timestamptz | `now()` |

Seeded with: Sales, Marketing, Finance, HR, IT.

### `profiles`

One row per user, created automatically at sign-up by the `on_auth_user_created` trigger.

| column | type | notes |
|---|---|---|
| `id` | uuid, PK | references `auth.users(id)`, cascade delete |
| `full_name` | text | taken from sign-up metadata `full_name` |
| `department_id` | uuid | references `departments(id)`, nullable; taken from sign-up metadata `department_id` if it is a valid, existing department |
| `role` | text, not null | `employee` (default) or `manager` |
| `created_at`, `updated_at` | timestamptz | `updated_at` set automatically on every update |

### `use_cases`

| column | type | notes |
|---|---|---|
| `id` | uuid, PK | `gen_random_uuid()` |
| `user_id` | uuid, not null | references `profiles(id)`, defaults to `auth.uid()` |
| `department_id` | uuid, not null | references `departments(id)`, chosen in the form (not the owner's department) |
| `title` | text, not null | not empty |
| `problem` | text, not null | not empty |
| `ai_tool` | text, not null | `ChatGPT`, `Claude`, `Copilot`, `Gemini` or `Other` |
| `hours_saved_per_week` | numeric(5,1) | nullable, `>= 0` |
| `status` | text, not null | `Idea` (default), `Testing`, `In use` or `Rejected` |
| `manager_comment` | text | nullable |
| `created_at`, `updated_at` | timestamptz | `updated_at` set automatically on every update |

### Access rules (enforced by RLS and triggers)

- RLS is enabled on every table. Logged-out visitors (`anon`) can read only `departments` (for the sign-up dropdown), nothing else.
- **departments:** everyone, logged in or not, can read them; nobody can change them from the app.
- **profiles:** users read and edit only their own profile; managers read all profiles. New profiles are always `employee`, and nobody can change a role from the app (trigger `prevent_role_change`). Roles are changed in the Supabase dashboard or SQL editor.
- **use_cases:** employees read, create, edit and delete only their own. Managers read all, and update `status` and `manager_comment` on anyone's. Managers can edit their own use cases fully, including status.
- Trigger `guard_use_case_changes`: forces employee inserts to `status = 'Idea'` and an empty `manager_comment`; blocks employees from changing `status` or `manager_comment`; blocks managers from changing anything but those two on other people's rows; blocks changes to `id`, `user_id` and `created_at`.
- `is_manager()` is `SECURITY DEFINER` with a fixed `search_path`, so policies can check the role without looping on `profiles`.

## Running locally

```bash
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm run dev               # http://localhost:5173
```

To set up the database, run the files in `supabase/migrations/` in order: paste each into the Supabase SQL editor, or run `supabase db push` with the Supabase CLI.

Other scripts:

- `npm run build`: production build into `dist/`
- `npm run preview`: serve the production build locally
- `npm run lint`: run oxlint
- `npm run seed`: add sample data (see below)

## Sample data

`npm run seed` (`scripts/seed-sample-data.mjs`) fills the database with sample data so the dashboard has numbers. It uses only the anon key from `.env` and supabase-js, like the app, so everything goes through RLS and the triggers. It refuses to run with a `service_role` or secret key.

1. Logs in, or signs up, `sample1@test.com` and `sample2@test.com` (password `test1234`, names "Sample Employee One" / "Sample Employee Two").
2. As each of them inserts their sample use cases: 16 in total, across all 5 departments (ids looked up by name) and all 5 AI tools, 1–8 hours per week. Inserts send no `status` or `manager_comment`, so they start as `Idea`.
3. Logs in as the demo manager (`DEMO_MANAGER_EMAIL` / `DEMO_MANAGER_PASSWORD` from `.env` if set, otherwise the demo account on the login page) and sets `status` and `manager_comment`: 9 In use, 3 Testing, 2 Rejected, 2 stay Idea. The demo manager must already have role `manager`.
4. Prints the totals the dashboard should show.

It is safe to run again: titles an employee already has are skipped, and use cases a manager already reviewed are not changed. With only the sample data the dashboard shows 35 h saved per week (In use), Idea 2 / Testing 3 / In use 9 / Rejected 2, and IT 15, Sales 8, HR 5, Marketing 5, Finance 2 hours by department.

## Rules

1. **Never use the Supabase `service_role` key**, anywhere in this project.
2. **Use only the anon key, read from env variables** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` via `import.meta.env`). Never hardcode keys.
3. **Never commit `.env`.** It is listed in `.gitignore`; only `.env.example` (without values) is committed.
4. **Security lives in the database, not the frontend.** Access control is enforced with Row Level Security (RLS) policies and triggers in Supabase. Frontend checks are for UX only and must never be the only protection.
5. **Every feature goes on its own branch** named `feature/<short-description>` and is merged into `main` through a pull request. Do not commit features directly to `main`.
6. **Commit often with clear messages** that say what changed and why.
7. **Keep this file up to date.** When the stack, folder structure, tables, commands or rules change, update CLAUDE.md in the same change.
