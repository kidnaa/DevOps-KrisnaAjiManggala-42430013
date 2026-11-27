import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, getSessionId, getUser, setSessionId, setUser } from './api'

let values
let storage

beforeEach(() => {
  values = new Map()
  storage = {
    getItem: vi.fn((key) => values.get(key) ?? null),
    setItem: vi.fn((key, value) => values.set(key, value)),
    removeItem: vi.fn((key) => values.delete(key)),
  }
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('session and user storage', () => {
  it('stores, reads, and removes the session ID', () => {
    expect(getSessionId()).toBeNull()
    setSessionId('session-123')
    expect(getSessionId()).toBe('session-123')
    setSessionId(null)
    expect(getSessionId()).toBeNull()
  })

  it('stores and reads the signed-in user', () => {
    const user = { id: 1, name: 'Owner', email: 'owner@example.test', role: 'OWNER' }
    setUser(user)
    expect(getUser()).toEqual(user)
    setUser(null)
    expect(getUser()).toBeNull()
  })

  it('returns null for malformed or unavailable stored data', () => {
    values.set('toko_user', '{')
    expect(getUser()).toBeNull()

    vi.stubGlobal('localStorage', {
      getItem() { throw new Error('storage unavailable') },
      setItem() { throw new Error('storage unavailable') },
      removeItem() { throw new Error('storage unavailable') },
    })
    expect(getSessionId()).toBeNull()
    expect(getUser()).toBeNull()
    expect(() => setSessionId('session-123')).not.toThrow()
    expect(() => setUser(null)).not.toThrow()
  })
})

describe('api requests', () => {
  it('sends the session ID and returns successful JSON', async () => {
    setSessionId('session-123')
    fetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ status: 'ok' }),
    })

    await expect(api('/health')).resolves.toEqual({ status: 'ok' })
    expect(fetch).toHaveBeenCalledWith('http://localhost:3000/api/health', expect.objectContaining({
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
        'X-Session-ID': 'session-123',
      }),
    }))
  })

  it('sends requests without a session and preserves caller headers', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ saved: true }),
    })

    await expect(api('/items', { headers: { 'X-Custom': 'value' } })).resolves.toEqual({ saved: true })
    expect(fetch).toHaveBeenCalledWith('http://localhost:3000/api/items', expect.objectContaining({
      headers: expect.objectContaining({
        'Content-Type': 'application/json',
        'X-Custom': 'value',
      }),
    }))
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('X-Session-ID')
  })

  it('throws the API error message or a fallback when the response is not JSON', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: vi.fn().mockResolvedValue({ message: 'Not allowed' }),
    })
    await expect(api('/private')).rejects.toThrow('Not allowed')

    fetch.mockResolvedValueOnce({
      ok: false,
      json: vi.fn().mockRejectedValue(new Error('invalid JSON')),
    })
    await expect(api('/private')).rejects.toThrow('Terjadi kesalahan')
  })
})
