import { getSupabaseClient } from '@/lib/supabase/client'
import type {
  ForgotPasswordFormValues,
  LoginFormValues,
  RegistrationFormValues,
  ResetPasswordFormValues,
} from '../schemas/auth-schemas'

export async function registerAccount(input: RegistrationFormValues) {
  const { data, error } = await getSupabaseClient().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        phone: input.phone,
      },
      emailRedirectTo: new URL('/login', window.location.origin).toString(),
    },
  })

  if (error) throw error
  if (!data.user) throw new Error('Registration did not return a user.')
  if (data.user.identities?.length === 0) {
    throw new Error('Registration could not be completed.')
  }

  return { requiresEmailConfirmation: data.session === null }
}

export async function signIn(input: LoginFormValues) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email: input.email,
    password: input.password,
  })
  if (error) throw error
  return data
}

export async function signOut() {
  const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function requestPasswordReset(input: ForgotPasswordFormValues) {
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(input.email, {
    redirectTo: new URL('/reset-password', window.location.origin).toString(),
  })
  if (error) throw error
}

export async function updatePassword(input: ResetPasswordFormValues) {
  const { error } = await getSupabaseClient().auth.updateUser({ password: input.password })
  if (error) throw error
}
