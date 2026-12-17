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
├── .env.example          # env variable names, no values
├── index.html
├── vite.config.js
└── package.json
```

## Database tables (Supabase)

- `departments`
- `profiles`
- `use_cases`

## Running locally

```bash
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm run dev               # http://localhost:5173
```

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
