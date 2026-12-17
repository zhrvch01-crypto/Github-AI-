# AI Use-Case Tracker

A small web app where employees log how they use AI tools at work, and a manager reviews those use cases and sees what they add up to.

**Live app:** https://github-ai.netlify.app/

## What it does

- **Employees** sign up, then log their AI use cases: the problem they solve, the AI tool they use (ChatGPT, Claude, Copilot, Gemini or Other), their department and how many hours it saves per week. They can edit and delete their own use cases and read the manager's feedback.
- **A manager** sees every use case, filters them by status and department, sets a status (Idea, Testing, In use or Rejected) and leaves a short comment.
- **A dashboard** for the manager shows the total hours saved per week (In use only), the number of use cases per status, hours saved by department (In use only) and the most used AI tools.

## Roles

| Role | Can do |
|---|---|
| **Employee** (every new account) | Create, read, edit and delete **only their own** use cases. Cannot change the status or the manager comment. |
| **Manager** | Everything an employee can do, plus: read **all** use cases, change their status and manager comment, and open the Review and Dashboard pages. |

Every new account starts as an employee, and nobody can change their own role from the app. A manager role is given by hand in the Supabase dashboard (see below).

The rules are enforced in the database with Row Level Security and triggers, not only in the browser.

## Stack

- [Vite](https://vite.dev/) + [React](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Supabase](https://supabase.com/): Postgres database, Auth and Row Level Security, used through `supabase-js`
- [Netlify](https://www.netlify.com/): hosting (`public/_redirects` sends every route to the app)

## Demo manager account

Below the login form, the login page has a **Demo manager account** box you can use to try the Review and Dashboard pages. It shows:

- **Email:** `demo.manager@example.com`
- **Password:** `DemoManager2026`

Click **Fill in demo account** to put these into the login form, then click **Log in**. This is a public demo account; don't store anything private in it.

## Run it locally

You need [Node.js](https://nodejs.org/) and a Supabase project.

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Open `.env` and fill in the two values from your Supabase project (**Project Settings → API**):

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Use the **anon / public** key only. Never use the `service_role` key, and never commit `.env` (it is in `.gitignore`).

Then start the app:

```bash
npm run dev                 # http://localhost:5173
```

### Set up the database

The schema, security rules and the five departments are in [`supabase/migrations/`](supabase/migrations/). Apply the files in order, either:

- in the Supabase dashboard: open **SQL Editor**, paste the contents of each file and click **Run**, or
- with the [Supabase CLI](https://supabase.com/docs/guides/cli): `supabase link`, then `supabase db push`.

In **Authentication → Sign In / Providers → Email**, turn **Confirm email** off, so new users are logged in right after sign-up.

### Make someone a manager

Sign up in the app, then run this in the Supabase SQL Editor with that email address:

```sql
update public.profiles set role = 'manager'
where id = (select id from auth.users where email = 'demo.manager@example.com');
```

### Add sample data

```bash
npm run seed
```

This signs up two sample employees (`sample1@test.com` and `sample2@test.com`), adds 16 sample use cases as them, and then reviews them as the demo manager, so the dashboard has numbers to show. It uses the same anon key and rules as the app, so the demo manager must already exist and be a manager. It is safe to run more than once: existing use cases are skipped.

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Check the code with oxlint |

## Project notes

Folder structure, database columns, routes and the project's working rules are in [`CLAUDE.md`](CLAUDE.md).
