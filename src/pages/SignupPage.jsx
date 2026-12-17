import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authErrorMessage } from '../auth/authErrors'
import { AuthCard, FormError, buttonClass, inputClass } from '../components/AuthCard'
import { supabase } from '../lib/supabase'

const MIN_PASSWORD_LENGTH = 6

export function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }
    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Your password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      return
    }

    setSubmitting(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Saved to profiles.full_name by the handle_new_user() database trigger.
        options: { data: { full_name: fullName.trim() } },
      })
      if (signUpError) {
        setError(authErrorMessage(signUpError))
        setSubmitting(false)
        return
      }
      if (!data.session) {
        // Only happens if email confirmation is switched on in Supabase.
        setNotice('Account created. Check your email to confirm it, then log in.')
        setSubmitting(false)
      }
      // With a session, GuestRoute redirects to /my-use-cases.
    } catch (err) {
      setError(authErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Sign up"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-slate-900 underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />
        {notice && (
          <p role="status" className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {notice}
          </p>
        )}

        <label className="block text-sm font-medium text-slate-700">
          Full name
          <input
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
        </label>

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
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">
            At least {MIN_PASSWORD_LENGTH} characters.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || !fullName.trim() || !email.trim() || !password}
          className={buttonClass}
        >
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
    </AuthCard>
  )
}
