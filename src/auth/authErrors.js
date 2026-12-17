// Turns Supabase Auth errors into messages a user can act on.
const MESSAGES = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Your email address is not confirmed yet.',
  user_already_exists: 'An account with this email already exists. Log in instead.',
  email_exists: 'An account with this email already exists. Log in instead.',
  weak_password: 'This password is too weak. Use at least 6 characters.',
  email_address_invalid: 'This email address is not valid.',
  validation_failed: 'Please check your email address and password.',
  signup_disabled: 'Sign-up is currently turned off.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  over_email_send_rate_limit: 'Too many attempts. Wait a minute and try again.',
}

export function authErrorMessage(error) {
  if (!error) return ''
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]
  if (error.status === 0 || error.name === 'AuthRetryableFetchError' || error instanceof TypeError) {
    return 'Could not reach the server. Check your internet connection and try again.'
  }
  return error.message || 'Something went wrong. Please try again.'
}
