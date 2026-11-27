import { describe, expect, it, vi } from 'vitest'
import { requireAuth, requireRole } from './middleware.js'
import { createSession, deleteSession } from './sessions.js'

function makeResponse() {
  return {
    locals: {},
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  }
}

describe('requireAuth', () => {
  it('rejects requests without a valid session', () => {
    const req = { get: vi.fn().mockReturnValue(undefined) }
    const res = makeResponse()
    const next = vi.fn()

    requireAuth(req, res, next)

    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.json).toHaveBeenCalledWith({ message: 'Belum login' })
    expect(next).not.toHaveBeenCalled()
  })

  it('attaches the session user and continues', () => {
    const user = { id: 12, role: 'STAFF' }
    const sessionId = createSession(user)
    const req = { get: vi.fn().mockReturnValue(sessionId) }
    const res = makeResponse()
    const next = vi.fn()

    requireAuth(req, res, next)

    expect(res.locals.user).toEqual(user)
    expect(next).toHaveBeenCalledOnce()
    deleteSession(sessionId)
  })
})

describe('requireRole', () => {
  it('allows users with an allowed role', () => {
    const res = makeResponse()
    res.locals.user = { id: 1, role: 'OWNER' }
    const next = vi.fn()

    requireRole('OWNER')({}, res, next)

    expect(next).toHaveBeenCalledOnce()
    expect(res.status).not.toHaveBeenCalled()
  })

  it('rejects users without an allowed role', () => {
    const res = makeResponse()
    res.locals.user = { id: 2, role: 'STAFF' }
    const next = vi.fn()

    requireRole('OWNER')({}, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(res.json).toHaveBeenCalledWith({ message: 'Tidak punya akses' })
    expect(next).not.toHaveBeenCalled()
  })

  it('rejects requests without an authenticated user', () => {
    const res = makeResponse()
    const next = vi.fn()

    requireRole('OWNER')({}, res, next)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(next).not.toHaveBeenCalled()
  })
})
