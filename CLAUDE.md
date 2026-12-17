# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Stack

- **Vite**: dev server and build tool
- **React**: UI library (JavaScript/JSX, no TypeScript)
- **Tailwind CSS v4**: styling, loaded through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`; `src/index.css` contains `@import "tailwindcss";`
- **supabase-js**: database, auth and API client
- **Netlify**: hosting. `public/_redirects` (`/* /index.html 200`) sends every route to the SPA.

## Folder structure

```
.
├── public/
│   ├── _redirects        # Netlify SPA fallback
│   └── favicon.svg
├── src/
│   ├── lib/
│   │   └── supabase.js   # shared Supabase client (anon key from env)
│   ├── App.jsx           # root component
│   ├── index.css         # Tailwind entry
│   └── main.jsx          # React entry point
├── supabase/
│   └── migrations/       # SQL migrations: tables, RLS policies, triggers, seed data
├── .env.example          # env variable names, no values
├── index.html
├── vite.config.js
└── package.json
```

## Database (Supabase)

The schema is defined in `supabase/migrations/`. Change the database only through a new migration file, never by editing an applied one.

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
| `department_id` | uuid | references `departments(id)`, nullable |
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

- RLS is enabled on every table. Logged-out visitors (`anon`) can read nothing.
- **departments:** every logged-in user can read them; nobody can change them from the app.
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

## Rules

1. **Never use the Supabase `service_role` key**, anywhere in this project.
2. **Use only the anon key, read from env variables** (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` via `import.meta.env`). Never hardcode keys.
3. **Never commit `.env`.** It is listed in `.gitignore`; only `.env.example` (without values) is committed.
4. **Security lives in the database, not the frontend.** Access control is enforced with Row Level Security (RLS) policies and triggers in Supabase. Frontend checks are for UX only and must never be the only protection.
5. **Every feature goes on its own branch** named `feature/<short-description>` and is merged into `main` through a pull request. Do not commit features directly to `main`.
6. **Commit often with clear messages** that say what changed and why.
7. **Keep this file up to date.** When the stack, folder structure, tables, commands or rules change, update CLAUDE.md in the same change.
