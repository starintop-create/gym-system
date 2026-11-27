import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
}))

vi.mock('../../src/lib/supabase/client', () => ({
  getSupabaseClient: () => ({ auth: { signOut: mocks.signOut } }),
}))

import { signOut } from '../../src/features/auth/services/auth-service.js'

describe('authentication sign out', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.signOut.mockResolvedValue({ error: null })
  })

  it('clears only the current Supabase session', async () => {
    await signOut()
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('surfaces logout failures to the caller', async () => {
    const error = new Error('network failure')
    mocks.signOut.mockResolvedValue({ error })
    await expect(signOut()).rejects.toBe(error)
  })
})
