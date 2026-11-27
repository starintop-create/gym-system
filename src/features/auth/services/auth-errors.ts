import { SupabaseConfigurationError } from '@/lib/supabase/client'

export type AuthErrorKey =
  | 'errors.configuration'
  | 'errors.duplicateEmail'
  | 'errors.invalidCredentials'
  | 'errors.emailNotConfirmed'
  | 'errors.weakPassword'
  | 'errors.expiredRecovery'
  | 'errors.rateLimit'
  | 'errors.network'
  | 'errors.generic'

function getErrorCode(error: unknown) {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined
  }
  return typeof error.code === 'string' ? error.code : undefined
}

function getErrorName(error: unknown) {
  if (typeof error !== 'object' || error === null || !('name' in error)) {
    return undefined
  }
  return typeof error.name === 'string' ? error.name : undefined
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : ''
}

export function getAuthErrorKey(error: unknown): AuthErrorKey {
  if (error instanceof SupabaseConfigurationError) return 'errors.configuration'

  switch (getErrorCode(error)) {
    case 'user_already_exists':
    case 'email_exists':
      return 'errors.duplicateEmail'
    case 'invalid_credentials':
      return 'errors.invalidCredentials'
    case 'email_not_confirmed':
      return 'errors.emailNotConfirmed'
    case 'weak_password':
      return 'errors.weakPassword'
    case 'otp_expired':
    case 'recovery_token_invalid':
    case 'session_not_found':
    case 'flow_state_not_found':
      return 'errors.expiredRecovery'
    case 'over_email_send_rate_limit':
    case 'too_many_requests':
      return 'errors.rateLimit'
  }

  if (
    error instanceof TypeError
    || getErrorName(error)?.toLowerCase().includes('fetch')
    || /failed to fetch|network|connection/i.test(getErrorMessage(error))
  ) return 'errors.network'
  return 'errors.generic'
}
