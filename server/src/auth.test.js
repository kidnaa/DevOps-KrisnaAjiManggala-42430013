import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { once } from 'node:events'
import express from 'express'

const mocks = vi.hoisted(() => ({
  first: vi.fn(),
  where: vi.fn(),
  compare: vi.fn(),
}))

vi.mock('./prisma/db.js', () => ({
  db: { orm: { public: { User: { where: mocks.where } } } },
}))
vi.mock('bcrypt', () => ({
  default: { compare: mocks.compare },
}))

import { authRouter } from './auth.js'
import { createSession, deleteSession, getSession } from './sessions.js'

const app = express()
app.use(express.json(), authRouter)
let server
let baseUrl

beforeAll(async () => {
  mocks.where.mockImplementation(() => ({ first: mocks.first }))
  server = app.listen(0)
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
})

beforeEach(() => {
  mocks.first.mockReset()
  mocks.compare.mockReset()
})

async function login(body) {
  return fetch(`${baseUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('login route', () => {
  it('rejects malformed credentials', async () => {
    const response = await login({ email: 'not-an-email', password: '' })
    expect(response.status).toBe(400)
    expect(mocks.where).not.toHaveBeenCalled()
  })

  it('rejects unknown users and incorrect passwords', async () => {
    mocks.first.mockResolvedValueOnce(null)
    const unknownUserResponse = await login({ email: 'staff@example.test', password: 'pass' })
    expect(unknownUserResponse.status).toBe(401)
    expect(mocks.compare).not.toHaveBeenCalled()

    mocks.first.mockResolvedValueOnce({ passwordHash: 'hash' })
    mocks.compare.mockResolvedValueOnce(false)
    const wrongPasswordResponse = await login({ email: 'staff@example.test', password: 'wrong' })
    expect(wrongPasswordResponse.status).toBe(401)
  })

  it('creates a session after valid credentials', async () => {
    mocks.first.mockResolvedValueOnce({
      id: 14,
      name: 'Owner',
      email: 'owner@example.test',
      role: 'OWNER',
      passwordHash: 'hash',
    })
    mocks.compare.mockResolvedValueOnce(true)

    const response = await login({ email: 'owner@example.test', password: 'correct' })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.user).toEqual({
      id: 14,
      name: 'Owner',
      email: 'owner@example.test',
      role: 'OWNER',
    })
    expect(getSession(data.sessionId)).toEqual({ id: 14, role: 'OWNER' })
    deleteSession(data.sessionId)
  })
})

describe('logout route', () => {
  it('invalidates the supplied session and succeeds without one', async () => {
    const sessionId = createSession({ id: 42, role: 'STAFF' })

    const response = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: { 'X-Session-ID': sessionId },
    })
    expect(response.status).toBe(204)
    expect(getSession(sessionId)).toBeNull()

    const emptyResponse = await fetch(`${baseUrl}/logout`, { method: 'POST' })
    expect(emptyResponse.status).toBe(204)
  })
})
