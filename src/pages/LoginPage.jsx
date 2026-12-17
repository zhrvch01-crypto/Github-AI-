import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authErrorMessage } from '../auth/authErrors'
import { AuthCard, FormError, buttonClass, inputClass } from '../components/AuthCard'
import { supabase } from '../lib/supabase'

// ============================================================================
// DEMO MANAGER ACCOUNT
// Shown on the login page so testers can log in as a manager.
// The account must exist in Supabase Auth and have role 'manager' in profiles.
// This ends up in the public JavaScript bundle: only use a throwaway demo
// account, never a real person's password.
// ============================================================================
const DEMO_MANAGER_EMAIL = 'demo.manager@example.com'
const DEMO_MANAGER_PASSWORD = 'DemoManager2026'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    setSubmitting(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        setError(authErrorMessage(signInError))
        setSubmitting(false)
      }
      // On success GuestRoute redirects to /my-use-cases.
    } catch (err) {
      setError(authErrorMessage(err))
      setSubmitting(false)
    }
  }

  function fillDemoAccount() {
    setEmail(DEMO_MANAGER_EMAIL)
    setPassword(DEMO_MANAGER_PASSWORD)
    setError('')
  }

  const demoFilledIn = DEMO_MANAGER_EMAIL !== '' && DEMO_MANAGER_PASSWORD !== ''

  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-slate-900 underline">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>

        <button type="submit" disabled={submitting || !email.trim() || !password} className={buttonClass}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      {/* Demo manager account — values are set at the top of this file */}
      <section className="mt-6 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
        <h2 className="font-medium text-slate-900">Demo manager account</h2>
        {demoFilledIn ? (
          <>
            <dl className="mt-2 space-y-1 text-slate-700">
              <div>
                <dt className="inline">Email: </dt>
                <dd className="inline font-mono">{DEMO_MANAGER_EMAIL}</dd>
              </div>
              <div>
                <dt className="inline">Password: </dt>
                <dd className="inline font-mono">{DEMO_MANAGER_PASSWORD}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={fillDemoAccount}
              className="mt-3 text-sm font-medium text-slate-900 underline"
            >
              Fill in demo account
            </button>
          </>
        ) : (
          <p className="mt-2 text-slate-500">Placeholder: not set yet.</p>
        )}
      </section>
    </AuthCard>
  )
}
