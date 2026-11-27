import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSession, deleteSession, getSession } from './sessions.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('session store', () => {
  it('creates a random session for the supplied user', () => {
    const user = { id: 7, role: 'OWNER' }
    const id = createSession(user)

    expect(id).toMatch(/^[a-f0-9]{64}$/)
    expect(getSession(id)).toEqual(user)
  })

  it('returns null for missing or expired sessions', () => {
    expect(getSession('missing')).toBeNull()

    vi.useFakeTimers()
    const id = createSession({ id: 8, role: 'STAFF' })
    vi.advanceTimersByTime(8 * 60 * 60 * 1000)
    const freshId = createSession({ id: 10, role: 'OWNER' })
    expect(getSession(id)).toBeNull()
    expect(getSession(freshId)).toEqual({ id: 10, role: 'OWNER' })

    const expiredId = createSession({ id: 11, role: 'STAFF' })
    vi.advanceTimersByTime(8 * 60 * 60 * 1000)
    expect(getSession(expiredId)).toBeNull()
  })

  it('deletes sessions explicitly', () => {
    const id = createSession({ id: 9, role: 'STAFF' })
    deleteSession(id)
    expect(getSession(id)).toBeNull()
  })
})
