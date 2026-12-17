import { supabase } from '../lib/supabase'

// Centered card used by the login and sign-up pages.
export function AuthCard({ title, children, footer }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="mb-6 text-2xl font-semibold text-slate-900">{title}</h1>
          {!supabase && (
            <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              Supabase is not configured. Copy <code>.env.example</code> to <code>.env</code>, fill in the
              values and restart <code>npm run dev</code>.
            </p>
          )}
          {children}
        </div>
        {footer && <div className="mt-4 text-center text-sm text-slate-600">{footer}</div>}
      </div>
    </main>
  )
}

export function FormError({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      {message}
    </p>
  )
}

export const inputClass =
  'mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm ' +
  'focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200'

export const buttonClass =
  'w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700 ' +
  'disabled:cursor-not-allowed disabled:opacity-60'
