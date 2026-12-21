import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createApp } from '../src/app.ts'
import { validatePassword } from '../../FE/src/lib/validation.ts'
import { createServices, type WorkerEnv } from '../src/config/env.ts'
import { barrier, transition, type Barrier, type SessionState } from '../src/auth/state.ts'

const origin = 'https://app.example'
const credentials = { email: 'admin@example.org', password: 'fake-password-only' }
const userId = crypto.randomUUID()
const headers = { Origin: origin, 'X-CSRF-Protection': '1', 'Content-Type': 'application/json' }
const newPassword = 'Different-test-password-32!'
const passwordPair = { newPassword, confirmPassword: newPassword }
const resetBody = { ...passwordPair, code: crypto.randomUUID() }
const changeBody = { ...passwordPair, currentPassword: credentials.password }
const totp = '651903'
const setupKey = 'JBSWY3DPEHPK3PXP'

function fixture(t: TestContext, runtime?: 'local' | 'deployed') {
  const state = {
    confirmed: true, invalid: false, active: true, role: 'SUPER_ADMIN', aal: 'aal1',
    revoked: 0, exchanges: 0, invalidUser: false, limited: false, outage: false,
    noRotation: false, badRefresh: false, unexpectedId: false, attempts: 0, logoutError: false,
    invalidRecovery: false, expired: false, wrongPurpose: false, unknown: false, sent: 0,
    updates: 0, global: 0, enrolled: false, verified: 0, passwordLimited: '',
    failedGlobal: false, invalidPassword: false, pkce: false, submittedCurrent: false, staleMfa: false,
    pending: false, enrollments: 0, deleted: 0, mfaLimited: '', downgrade: false,
    factorRequests: 0, insufficientAal: false, passwordWrites: 0, expectedPassword: newPassword,
    changedSession: false, stalePassword: false, expiredChallenge: false,
  }
  const sessions = new Map<string, SessionState>()
  const accounts = new Map<string, Barrier>()
  const tasks: Promise<unknown>[] = []
  const env: WorkerEnv['Bindings'] = {
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abcdefghijklmnopqrstuvwxyz',
    ALLOWED_ORIGINS: origin,
    RECOVERY_REDIRECT_URL: origin + '/reset-password',
    PASSWORD_LIMIT: { limit: ({key}) => Promise.resolve({
      success: !state.passwordLimited || !key.includes(state.passwordLimited),
    }) },
    LOGIN_LIMIT: { limit: () => Promise.resolve({ success: !state.limited }) },
    MFA_LIMIT: { limit: ({key}) => Promise.resolve({
      success: !state.mfaLimited || !key.includes(state.mfaLimited),
    }) },
    SESSIONS: {
      getByName(name) {
        return { account(cmd) {
          const next = barrier(accounts.get(name) ?? { cutoff: 0 }, cmd, Date.now())
          if (next) accounts.set(name, next)
          return Promise.resolve(next?.cutoff ?? -1)
        }, change(cmd) {
          const next = transition(sessions.get(name), cmd, Date.now())
          if (next === null) sessions.delete(name)
          else if (next) sessions.set(name, next)
          return Promise.resolve(next !== undefined)
        } }
      },
    },
  }
  let sid = crypto.randomUUID()
  let activePassword = credentials.password
  const upgraded = new Set<string>()
  let refresh = ''
  const tokens = new Set<string>()
  let factorId = crypto.randomUUID()
  let challengeId = crypto.randomUUID()
  const reject = () => Response.json({ message: 'private-provider-message', error_code: 'invalid_credentials' }, { status: 400 })
  // Use the actual Supabase client with synthetic HTTP responses. No network or real credentials.
  t.mock.method(globalThis, 'fetch', (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
    const user = { id: userId, email: credentials.email, is_anonymous: false,
      factors: state.enrolled || state.pending ? [{
        id: factorId, status: state.enrolled ? 'verified' : 'unverified',
        factor_type: 'totp', friendly_name: 'KOD Authenticator',
      }] : [],
      email_confirmed_at: state.confirmed ? '2025-01-01T00:00:00Z' : null }
    const body = typeof init?.body === 'string' ? init.body : ''
    if (url.pathname.includes('/factors')) state.factorRequests++
    if (url.pathname.endsWith('/recover')) {
      state.sent++
      state.pkce = body.includes('"code_challenge_method":"s256"') && !body.includes('code_verifier') &&
        url.searchParams.get('redirect_to') === origin + '/reset-password'
      return state.unknown ? reject() : Response.json({})
    }
    if (url.pathname.endsWith('/user') && init?.method === 'PUT') {
      state.passwordWrites++
      if (state.insufficientAal) return Response.json({
        error_code: 'insufficient_aal', msg: 'private-provider-message',
      }, { status: 401 })
      if (!body.includes(JSON.stringify(state.expectedPassword))) return reject()
      state.submittedCurrent = body.includes('"current_password"')
      activePassword = state.expectedPassword
      state.updates++
      return Response.json(user)
    }
    if (url.pathname.endsWith('/logout') && url.searchParams.get('scope') === 'global') {
      state.global++
      return state.failedGlobal ? reject() : new Response(null, { status: 204 })
    }
    if (url.pathname.endsWith('/user')) return state.invalidUser ? reject() : Response.json(user)
    if (url.pathname.endsWith('/logout') && url.searchParams.get('scope') === 'local') {
      state.revoked++
      if (state.logoutError) return reject()
      return new Response(null, { status: 204 })
    }
    let method = 'password'
    let aal = state.aal
    if (url.pathname.endsWith('/factors') && init?.method === 'POST') {
      if (state.enrolled || state.pending || !body.includes('"factor_type":"totp"')) return reject()
      state.pending = true
      state.enrollments++
      factorId = crypto.randomUUID()
      return Response.json({ id: factorId, type: 'totp', totp: {
        secret: setupKey, qr_code: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
      } })
    }
    if (url.pathname.endsWith('/' + factorId) && init?.method === 'DELETE') {
      state.deleted++
      if (state.enrolled || !state.pending) return reject()
      state.pending = false
      return Response.json({ id: factorId })
    }
    if (url.pathname.endsWith('/' + factorId + '/challenge')) {
      challengeId = crypto.randomUUID()
      return Response.json({ id: challengeId, expires_at: Math.floor(Date.now() / 1000) + 300 })
    }
    if (url.pathname.endsWith('/' + factorId + '/verify')) {
      if (!body.includes(totp) || !body.includes(challengeId) || state.expiredChallenge) return reject()
      state.verified++
      upgraded.add(sid)
      state.enrolled = true
      state.pending = false
      method = 'totp'
      aal = state.downgrade ? 'aal1' : 'aal2'
      if (state.changedSession) sid = crypto.randomUUID()
    } else if (url.searchParams.get('grant_type') === 'pkce') {
      if (state.invalidRecovery || !body.includes('code_verifier') || !body.includes(resetBody.code)) return reject()
      sid = crypto.randomUUID()
      method = state.wrongPurpose ? 'magiclink' : 'recovery'
      aal = 'aal1'
    } else if (url.searchParams.get('grant_type') === 'password') {
      state.attempts++
      if (state.invalid || state.invalidPassword || !body.includes(JSON.stringify(activePassword))) return reject()
      sid = crypto.randomUUID()
    } else if (url.searchParams.get('grant_type') === 'refresh_token') {
      state.exchanges++
      if (state.badRefresh) return reject()
      if (upgraded.has(sid)) aal = 'aal2'
    } else return reject()
    const payload = { sub: state.unexpectedId ? crypto.randomUUID() : userId,
      exp: Math.floor(Date.now() / 1000) + (state.expired ? -1 : 3600), session_id: sid, aal,
      amr: [{ method, timestamp: Math.floor(Date.now() / 1000) - (state.stalePassword ? 700 : 0) },
        ...(aal === 'aal2' ? [{ method: 'totp', timestamp: Math.floor(Date.now() / 1000) - (state.staleMfa ? 600 : 0) }] : [])] }
    const access = 'eyJhbGciOiJIUzI1NiJ9.' + btoa(JSON.stringify(payload)).replace(/=+$/, '') + '.c2ln'
    if (!refresh || !state.noRotation) refresh = crypto.randomUUID()
    tokens.add(access)
    tokens.add(refresh)
    return Response.json({ access_token: access, refresh_token: refresh, expires_in: 3600, token_type: 'bearer', user })
  })
  const app = createApp((bindings) => ({
    ...createServices(bindings),
    activeProfile(id) {
      if (state.outage) throw new Error('private-database-message')
      return Promise.resolve(state.active && id === userId ?
        { id, fullName: 'Example Admin', role: state.role } : null)
    },
  }), runtime)
  app.get('/api/business', c => c.json({ ok: true }))
  async function request(path: string, cookie = '', body: unknown = {}, extra: Record<string, string> = {}) {
    const get = path === 'me' || path === 'business' || path === 'mfa/status'
    const url = path === 'business' ? '/api/business' : '/api/auth/' + path
    const res = await app.request(url, {
      method: get ? 'GET' : 'POST', headers: { ...headers, Cookie: cookie, ...extra },
      ...(!get && { body: JSON.stringify(body) }),
    }, env, { waitUntil(promise) { tasks.push(promise) }, passThroughOnException() {}, props: {} })
    await Promise.all(tasks)
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    const text = await res.text()
    if (path !== 'mfa/enroll' || res.status !== 200) {
      assert.ok(!text.includes(setupKey) && !text.includes('data:image/'))
    }
    for (const value of [...tokens, credentials.password, credentials.email, newPassword, resetBody.code, totp,
      'private-', 'access_token', 'refresh_token']) {
      assert.ok(!text.includes(value), 'Response leaked a sensitive value')
    }
    const cookies = res.headers.getSetCookie()
    return { status: res.status, text, cookies, cookie: cookies.map(v => v.split(';')[0]).join('; ') }
  }
  const login = (cookie = '') => request('login', cookie, { ...credentials, password: activePassword })
  const forgot = () => request('forgot-password', '', { email: credentials.email })
  async function challenge(cookie: string) {
    const r = await request('mfa/challenge', cookie)
    assert.equal(r.status, 200)
    const data: unknown = JSON.parse(r.text)
    assert.ok(data && typeof data === 'object' && 'challengeId' in data && typeof data.challengeId === 'string')
    return { challengeId: data.challengeId, code: totp }
  }
  return { state, request, login, forgot, env, challenge }
}

await test('local password-only access keeps real AAL1, refresh, revocation and security gates', async t => {
  const { env, request, login, state } = fixture(t, 'local')
  env.MFA_REQUIRED = 'false'
  state.enrolled = true
  const status = { aal: 'aal1', mfaRequired: false }
  assert.equal((await request('business')).status, 401)
  const first = await login()
  assert.deepEqual(JSON.parse(first.text), status)
  assert.deepEqual(JSON.parse((await request('me', first.cookie)).text), {
    ...status, profile: { id: userId, fullName: 'Example Admin', role: 'SUPER_ADMIN' },
  })
  assert.equal((await request('business', first.cookie)).status, 200)
  assert.equal((await request('change-password', first.cookie, changeBody)).status, 403)
  assert.equal((await request('mfa/enroll', first.cookie)).status, 409)
  assert.equal(state.deleted, 0)
  assert.equal(state.updates, 0)
  const renewed = await request('refresh', first.cookie)
  assert.deepEqual(JSON.parse(renewed.text), status)
  assert.equal((await request('business', first.cookie)).status, 401)
  assert.equal((await request('business', renewed.cookie)).status, 200)
  env.MFA_REQUIRED = 'true'
  assert.equal((await request('business', renewed.cookie)).status, 403)
  assert.deepEqual(JSON.parse((await request('me', renewed.cookie)).text), { aal: 'aal1', mfaRequired: true })
  env.MFA_REQUIRED = 'false'
  state.active = false
  assert.equal((await request('business', renewed.cookie)).status, 403)
  state.active = true
  state.role = 'USER'
  assert.equal((await request('business', renewed.cookie)).status, 403)
  state.role = 'SUPER_ADMIN'
  assert.equal((await request('logout', renewed.cookie)).status, 204)
  assert.equal((await request('business', renewed.cookie)).status, 401)
  assert.equal((await request('refresh', renewed.cookie)).status, 401)
})

for (const runtime of ['local', 'deployed'] as const) {
  await test(`provider assurance denial stops recovery without escalation in ${runtime}`, async t => {
    const { env, request, state, forgot } = fixture(t, runtime)
    env.MFA_REQUIRED = 'false'
    state.enrolled = true
    state.insufficientAal = true
    const { cookie } = await forgot()
    const result = await request('reset-password', cookie, resetBody)
    assert.equal(result.status, 409)
    assert.deepEqual(JSON.parse(result.text), { error: 'Self-service reset unavailable' })
    assert.equal((await request('reset-password', cookie, resetBody)).status, 400)
    assert.equal(state.passwordWrites, 1)
    assert.equal(state.updates, 0)
    assert.equal(state.factorRequests, 0)
    assert.equal(state.global, 0)
    assert.equal(state.revoked, 1)
    assert.equal(state.enrolled, true)
  })
}

for (const [runtime, setting] of [['local', 'true'], ['local', undefined],
  ['deployed', 'false'], [undefined, 'false']] as const) {
  await test(`MFA enforced for ${runtime ?? 'default'} runtime and ${setting ?? 'missing'} setting`, async t => {
    const { env, login, request, challenge, state } = fixture(t, runtime)
    if (setting !== undefined) env.MFA_REQUIRED = setting
    state.enrolled = true
    const first = await login()
    const restricted = { aal: 'aal1', mfaRequired: true }
    assert.deepEqual(JSON.parse(first.text), restricted)
    assert.deepEqual(JSON.parse((await request('me', first.cookie)).text), restricted)
    const refreshed = await request('refresh', first.cookie)
    assert.deepEqual(JSON.parse(refreshed.text), restricted)
    assert.equal((await request('business', refreshed.cookie)).status, 403)
    const result = await request('mfa/verify', refreshed.cookie, await challenge(refreshed.cookie))
    assert.deepEqual(JSON.parse(result.text), { aal: 'aal2', mfaRequired: false })
    assert.equal((await request('business', result.cookie)).status, 200)
    assert.equal(state.deleted, 0)
  })
}

for (const runtime of ['local', 'deployed'] as const) {
  await test(`invalid MFA configuration fails closed in ${runtime}`, async t => {
    const { env, login, state } = fixture(t, runtime)
    for (const invalid of ['', '0', 'False', 'off', ' false ']) {
      env.MFA_REQUIRED = invalid
      assert.equal((await login()).status, 500)
    }
    assert.equal(state.attempts, 0)
  })
}

await test('first enrollment rotates both cookies and grants AAL2 only after verification', async t => {
  const { login, request, challenge, state } = fixture(t)
  const { cookie } = await login()
  assert.deepEqual(JSON.parse((await request('mfa/status', cookie)).text), { mode: 'enroll', aal: 'aal1' })
  assert.equal((await request('business', cookie)).status, 403)
  const setup = await request('mfa/enroll', cookie)
  assert.equal(setup.status, 200)
  assert.ok(setup.text.includes(setupKey) && setup.text.includes('data:image/svg+xml'))
  assert.equal((await request('business', cookie)).status, 403)
  const input = await challenge(cookie)
  const verified = await request('mfa/verify', cookie, input)
  assert.equal(verified.status, 200)
  assert.deepEqual(JSON.parse(verified.text), { aal: 'aal2', mfaRequired: false })
  assert.equal(verified.cookies.length, 2)
  assert.ok(verified.cookies.every(v => v.includes('Secure') && v.includes('HttpOnly') && v.includes('SameSite=Strict')))
  assert.equal((await request('me', cookie)).status, 401)
  assert.equal((await request('mfa/verify', verified.cookie, input)).status, 409)
  assert.equal((await request('business', verified.cookie)).status, 200)
  assert.equal(state.verified, 1)
  const rotated = await request('refresh', verified.cookie)
  assert.equal(rotated.status, 200)
  assert.equal((await request('business', rotated.cookie)).status, 200)
  assert.equal((await request('logout', rotated.cookie)).status, 204)
  assert.equal((await request('business', rotated.cookie)).status, 401)
  const again = await login()
  assert.deepEqual(JSON.parse((await request('mfa/status', again.cookie)).text), { mode: 'verify', aal: 'aal1' })
  assert.equal((await request('mfa/enroll', again.cookie)).status, 409)
  assert.equal(state.deleted, 0)
  assert.equal(state.enrollments, 1)
})

await test('incomplete setup must restart in a new session and never removes a verified factor', async t => {
  const { login, request, challenge, state } = fixture(t)
  const first = await login()
  await request('mfa/enroll', first.cookie)
  const previous = await challenge(first.cookie)
  const second = await login()
  assert.ok((await request('mfa/status', second.cookie)).text.includes('restart'))
  assert.equal((await request('mfa/challenge', second.cookie)).status, 409)
  assert.equal((await request('mfa/enroll', second.cookie)).status, 200)
  assert.equal(state.deleted, 1)
  assert.equal((await request('mfa/verify', first.cookie, previous)).status, 409)
  const result = await request('mfa/verify', second.cookie, await challenge(second.cookie))
  assert.equal(result.status, 200)
  assert.equal((await request('mfa/enroll', first.cookie)).status, 409)
  assert.equal(state.deleted, 1)
})

await test('incorrect and expired TOTP attempts consume challenges, fresh challenges work', async t => {
  const { login, request, challenge, state } = fixture(t)
  state.enrolled = true
  const { cookie } = await login()
  const input = await challenge(cookie)
  for (const code of ['12345', '1234567', '12ab34', 123456]) {
    assert.equal((await request('mfa/verify', cookie, { ...input, code })).status, 400)
  }
  assert.equal((await request('mfa/verify', cookie, { ...input, code: '000000' })).status, 400)
  assert.equal((await request('mfa/verify', cookie, input)).status, 409)
  state.expiredChallenge = true
  assert.equal((await request('mfa/verify', cookie, await challenge(cookie))).status, 400)
  state.expiredChallenge = false
  const expired = await challenge(cookie)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 121000)
  assert.equal((await request('mfa/verify', cookie, expired)).status, 409)
  assert.equal((await request('business', cookie)).status, 403)
  const verified = await request('mfa/verify', cookie, await challenge(cookie))
  assert.equal(verified.status, 200)
  assert.equal((await request('change-password', verified.cookie, changeBody)).status, 204)
  assert.equal((await request('business', verified.cookie)).status, 401)
})

await test('challenge is bound to its session, one concurrent verification wins', async t => {
  const { login, request, state, challenge } = fixture(t)
  state.enrolled = true
  const other = await login()
  const { cookie } = await login()
  const input = await challenge(cookie)
  assert.equal((await request('mfa/verify', other.cookie, input)).status, 409)
  const responses = await Promise.all([request('mfa/verify', cookie, input), request('mfa/verify', cookie, input)])
  assert.equal(responses.filter(r => r.status === 200).length, 1)
  assert.equal(state.verified, 1)
  assert.ok(responses.filter(r => r.status !== 200).every(r => r.cookies.length === 0))
})

await test('MFA requires active administrator, fresh login for setup, CSRF and both rate limits', async t => {
  const { login, request, state } = fixture(t)
  state.stalePassword = true
  const { cookie } = await login()
  assert.equal((await request('mfa/enroll', cookie)).status, 403)
  for (const path of ['mfa/enroll', 'mfa/status', 'mfa/challenge', 'mfa/verify']) {
    assert.equal((await request(path)).status, 401)
    if (path !== 'mfa/status') {
      assert.equal((await request(path, cookie, {}, { 'X-CSRF-Protection': '' })).status, 403)
      assert.equal((await request(path, cookie, { factorId: crypto.randomUUID() })).status, 400)
    }
    for (const key of [':account:', ':ip:']) {
      state.mfaLimited = key
      assert.equal((await request(path, cookie)).status, 429)
    }
    state.mfaLimited = ''
    state.active = false
    assert.equal((await request(path, cookie)).status, 403)
    state.active = true
    state.role = 'OTHER'
    assert.equal((await request(path, cookie)).status, 403)
    state.role = 'SUPER_ADMIN'
  }
  assert.equal(state.enrollments, 0)
})

for (const failure of ['changedSession', 'noRotation', 'downgrade'] as const) {
  await test('MFA rejects unexpected provider upgrade ' + failure, async t => {
    const { login, request, state, challenge } = fixture(t)
    state.enrolled = true
    const { cookie } = await login()
    state[failure] = true
    const result = await request('mfa/verify', cookie, await challenge(cookie))
    assert.equal(result.status, 401)
    assert.equal((await request('business', cookie)).status, 401)
  })
}

await test('forgot is indistinguishable on provider rejection and uses the configured PKCE redirect', async t => {
  const { state, forgot, request, env } = fixture(t)
  const known = await forgot()
  state.unknown = true
  const unknown = await request('forgot-password', '', { email: 'other@example.org' })
  assert.equal(known.status, 202)
  assert.equal(unknown.status, known.status)
  assert.equal(unknown.text, known.text)
  assert.ok(state.pkce && state.sent === 2)
  assert.ok([known, unknown].every(r => r.cookies.length === 1 &&
    ['__Host-kod-recovery', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=900']
      .every(flag => r.cookies[0]?.includes(flag))))
  assert.ok(known.cookie !== unknown.cookie)
  const injected = await request('forgot-password', '', { email: credentials.email, redirectTo: 'https://evil.example' })
  assert.equal(injected.status, 400)
  env.RECOVERY_REDIRECT_URL = 'https://evil.example/reset-password'
  assert.equal((await forgot()).status, 500)
  assert.equal(state.sent, 2)
})

await test('reset consumes the code, isolates recovery, revokes all devices and rejects replay', async t => {
  const { state, login, forgot, request } = fixture(t)
  const devices = [await login(), await login()]
  const recovery = await forgot()
  assert.equal((await request('me', recovery.cookie)).status, 401)
  assert.equal((await request('business', recovery.cookie)).status, 401)
  const result = await request('reset-password', recovery.cookie, resetBody)
  assert.equal(result.status, 204)
  assert.ok(result.cookies.length >= 3 && result.cookies.every(v => v.includes('Max-Age=0')))
  assert.equal((await request('reset-password', recovery.cookie, resetBody)).status, 400)
  assert.equal(state.updates, 1)
  assert.equal(state.global, 1)
  assert.equal(state.submittedCurrent, false)
  for (const device of devices) {
    assert.equal((await request('me', device.cookie)).status, 401)
    assert.equal((await request('refresh', device.cookie)).status, 401)
  }
})

for (const field of ['invalidRecovery', 'expired', 'wrongPurpose', 'invalidUser', 'unconfirmed', 'inactive'] as const) {
  await test('recovery rejected for ' + field, async t => {
    const { state, forgot, request } = fixture(t)
    if (field === 'unconfirmed') state.confirmed = false
    else if (field === 'inactive') state.active = false
    else state[field] = true
    const r = await request('reset-password', (await forgot()).cookie, resetBody)
    assert.equal(r.status, 400)
    assert.equal(state.updates, 0)
    assert.equal(state.global, 0)
  })
}

await test('reset rejects obsolete totp before exchange and never touches factors on provider success', async t => {
  const { state, forgot, request } = fixture(t)
  state.enrolled = true
  const recovery = await forgot()
  assert.equal((await request('reset-password', recovery.cookie, { ...resetBody, totp })).status, 400)
  assert.equal(state.passwordWrites, 0)
  assert.equal(state.updates, 0)
  const ok = await request('reset-password', recovery.cookie, resetBody)
  assert.equal(ok.status, 204)
  assert.equal(state.factorRequests, 0)
  assert.equal(state.enrolled, true)
  assert.equal(state.updates, 1)
  assert.equal(state.global, 1)
})

await test('reset requires a browser verifier, strong password and matching confirmation', async t => {
  const { request, forgot, state } = fixture(t)
  assert.equal((await request('reset-password', '', resetBody)).status, 400)
  const { cookie } = await forgot()
  for (const body of [{ newPassword: 'tiny', confirmPassword: 'tiny' },
    { confirmPassword: 'mismatch' }, { email: credentials.email }, { type: 'recovery' }]) {
    assert.equal((await request('reset-password', cookie, { ...resetBody, ...body })).status, 400)
  }
  assert.equal(state.updates, 0)
  // Local field corrections and pre-exchange errors leave the verifier usable.
  assert.equal((await request('reset-password', cookie, resetBody)).status, 204)
})

const boundary = 'Aa!' + 'é'.repeat(34) + 'a'
for (const [name, value, valid] of [
  ['eight characters, no number and only three distinct characters', 'Aaaaaaa!', true],
  ['optional digit', 'Aaaaaa1!', true],
  ['72 UTF-8 bytes', boundary, true],
  ['73 UTF-8 bytes', boundary + 'a', false],
  ['too short', 'Aaaaaa!', false],
  ['only edge spaces reach eight', ' Aaaaaa! ', false],
  ['no lowercase', 'AAAAAA1!', false],
  ['no uppercase', 'aaaaaa1!', false],
  ['no special character', 'Aaaaaaa1', false],
  ['space is not a symbol', 'Aaa aaaa', false],
  ['confirmation mismatch', 'Aaaaaaa!', false],
] as const) {
  for (const route of ['reset-password', 'change-password'] as const) {
    await test(`UI and ${route} agree on ${name}`, async t => {
      const { state, request, login, forgot } = fixture(t)
      state.aal = 'aal2'
      state.expectedPassword = value
      const confirmPassword = name === 'confirmation mismatch' ? value + 'x' : value
      assert.equal(validatePassword(value, confirmPassword).valid, valid)
      const reset = route === 'reset-password'
      const { cookie } = reset ? await forgot() : await login()
      const result = await request(route, cookie, {
        ...(reset ? resetBody : changeBody), newPassword: value, confirmPassword,
      })
      assert.equal(result.status, valid ? 204 : 400)
      assert.equal(state.passwordWrites, valid ? 1 : 0)
    })
  }
}

await test('only local AAL1 without factors can change with current password and must sign in again', async t => {
  const { env, state, login, request } = fixture(t, 'local')
  env.MFA_REQUIRED = 'false'
  const first = await login()
  const other = await login()
  assert.deepEqual(JSON.parse(first.text), { aal: 'aal1', mfaRequired: false })
  const wrong = await request('change-password', first.cookie, { ...changeBody, currentPassword: 'wrong' })
  assert.equal(wrong.status, 400)
  assert.deepEqual(JSON.parse(wrong.text), { error: 'Incorrect current password', code: 'INVALID_CURRENT_PASSWORD' })
  assert.equal(state.passwordWrites, 0)
  const changed = await request('change-password', first.cookie, changeBody)
  assert.equal(changed.status, 204)
  assert.ok(state.submittedCurrent)
  assert.equal(state.global, 1)
  assert.equal(state.factorRequests, 0)
  assert.equal((await request('business', first.cookie)).status, 401)
  assert.equal((await request('refresh', other.cookie)).status, 401)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 1000)
  assert.equal((await request('login', '', credentials)).status, 401)
  const fresh = await request('login', '', { ...credentials, password: newPassword })
  assert.equal(fresh.status, 200)
  assert.deepEqual(JSON.parse(fresh.text), { aal: 'aal1', mfaRequired: false })
})

for (const runtime of ['local', 'deployed'] as const) {
  await test(`password change requires a fresh factor in ${runtime} with enrollment`, async t => {
    const { env, state, request, login, challenge } = fixture(t, runtime)
    env.MFA_REQUIRED = 'false'
    state.enrolled = true
    state.aal = runtime === 'local' ? 'aal1' : 'aal2'
    state.staleMfa = true
    const { cookie } = await login()
    const denied = await request('change-password', cookie, changeBody)
    assert.equal(denied.status, 403)
    assert.deepEqual(JSON.parse(denied.text), { error: 'Recent MFA required', code: 'RECENT_MFA_REQUIRED' })
    assert.equal(state.passwordWrites, 0)
    state.staleMfa = false
    const verified = await request('mfa/verify', cookie, await challenge(cookie))
    assert.equal(verified.status, 200)
    assert.equal((await request('change-password', verified.cookie, changeBody)).status, 204)
    assert.equal(state.deleted, 0)
    assert.equal(state.global, 1)
    state.aal = 'aal1'
    const now = Date.now()
    t.mock.method(Date, 'now', () => now + 1000)
    assert.equal((await request('login', '', credentials)).status, 401)
    const fresh = await request('login', '', { ...credentials, password: newPassword })
    assert.equal(fresh.status, 200)
    assert.deepEqual(JSON.parse(fresh.text), { aal: 'aal1', mfaRequired: runtime === 'deployed' })
    assert.equal((await request('business', fresh.cookie)).status, runtime === 'deployed' ? 403 : 200)
  })
}

await test('local password changes respect provider denial and invalidate old sessions', async t => {
  const { env, state, login, request } = fixture(t, 'local')
  env.MFA_REQUIRED = 'false'
  state.insufficientAal = true
  const { cookie } = await login()
  const result = await request('change-password', cookie, changeBody)
  assert.equal(result.status, 400)
  assert.deepEqual(JSON.parse(result.text), { error: 'Password update rejected', code: 'UPDATE_REJECTED' })
  assert.equal(state.passwordWrites, 1)
  assert.equal(state.updates, 0)
  assert.equal(state.factorRequests, 0)
  assert.equal((await request('business', cookie)).status, 401)
})

await test('pending enrollment and disabled local exception both prevent AAL1 changes', async t => {
  const { env, state, login, request } = fixture(t, 'local')
  const { cookie } = await login()
  env.MFA_REQUIRED = 'true'
  assert.equal((await request('change-password', cookie, changeBody)).status, 403)
  env.MFA_REQUIRED = 'false'
  state.pending = true
  assert.equal((await request('change-password', cookie, changeBody)).status, 403)
  assert.equal(state.passwordWrites, 0)
})

await test('password change enforces session, AAL2, profile and fresh current-password proof', async t => {
  const { request, state, login } = fixture(t)
  const run = async (cookie: string) => (await request('change-password', cookie, changeBody)).status
  assert.equal(await run(''), 401)
  assert.equal(await run((await login()).cookie), 403)
  state.aal = 'aal2'
  state.staleMfa = true
  assert.equal(await run((await login()).cookie), 403)
  state.staleMfa = false
  const { cookie } = await login()
  state.active = false
  assert.equal(await run(cookie), 403)
  state.active = true
  state.role = 'OTHER'
  assert.equal(await run(cookie), 403)
  state.role = 'SUPER_ADMIN'
  state.invalidPassword = true
  assert.equal((await request('change-password', cookie, { ...changeBody, currentPassword: 'wrong' })).status, 400)
  assert.equal(state.updates, 0)
})

await test('an expired or forged PKCE verifier cannot authorize recovery', async t => {
  const { forgot, request, state } = fixture(t)
  const r = await forgot()
  assert.equal((await request('reset-password', '__Host-kod-recovery=' + 'a'.repeat(72), resetBody)).status, 400)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 901000)
  assert.equal((await request('reset-password', r.cookie, resetBody)).status, 400)
  assert.equal(state.updates, 0)
})

await test('concurrent resets have one winner and fresh login still needs MFA', async t => {
  const { request, state, login, forgot } = fixture(t)
  const { cookie } = await forgot()
  const replies = await Promise.all([
    request('reset-password', cookie, resetBody),
    request('reset-password', cookie, resetBody),
  ])
  assert.deepEqual(replies.map(r => r.status).sort(), [204, 400])
  assert.equal(state.updates, 1)
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 1000)
  const fresh = await login()
  assert.equal(fresh.status, 200)
  assert.equal((await request('business', fresh.cookie)).status, 403)
})

await test('account lock rejects stale writers and fails closed on interruption', () => {
  const lock = barrier({ cutoff: 0 }, { action: 'lock', key: 'one', expected: 0 }, 100)
  assert.ok(lock)
  assert.equal(barrier(lock, { action: 'read' }, 101), null)
  assert.equal(barrier(lock, { action: 'release', key: 'other' }, 102), null)
  assert.equal(barrier(lock, { action: 'lock', key: 'two', expected: 0 }, 103), null)
  const expired = barrier(lock, { action: 'read' }, 60101)
  assert.equal(expired?.cutoff, 60100)
  assert.equal(barrier(lock, { action: 'lock', key: 'two', expected: 0 }, 60101), null)
})

await test('change denies reuse and mismatch and invalidates all old sessions after success', async t => {
  const { request, state, login } = fixture(t)
  state.aal = 'aal2'
  const first = await login()
  const second = await login()
  for (const fields of [{ currentPassword: newPassword }, { confirmPassword: 'wrong' }]) {
    assert.equal((await request('change-password', first.cookie, { ...changeBody, ...fields })).status, 400)
  }
  const result = await request('change-password', first.cookie, changeBody)
  assert.equal(result.status, 204)
  assert.equal(state.updates, 1)
  assert.equal(state.global, 1)
  assert.ok(state.submittedCurrent)
  assert.equal(state.revoked, 1)
  assert.ok(result.cookies.every(v => v.includes('Max-Age=0')))
  assert.equal((await request('business', first.cookie)).status, 401)
  assert.equal((await request('refresh', second.cookie)).status, 401)
})

await test('partial global revocation failure reports 503 and keeps application sessions invalid', async t => {
  const { state, request, login, forgot } = fixture(t)
  const device = await login()
  state.failedGlobal = true
  assert.equal((await request('reset-password', (await forgot()).cookie, resetBody)).status, 503)
  assert.equal((await request('me', device.cookie)).status, 401)
})

await test('all three routes enforce CSRF and separate IP and identity rate limits', async t => {
  const { state, request, login, forgot } = fixture(t)
  state.aal = 'aal2'
  const auth = await login()
  const recovery = await forgot()
  for (const [path, cookie, body] of [
    ['forgot-password', '', { email: credentials.email }],
    ['reset-password', recovery.cookie, resetBody],
    ['change-password', auth.cookie, changeBody],
  ] as const) {
    assert.equal((await request(path, cookie, body, { 'X-CSRF-Protection': '' })).status, 403)
    for (const scope of [':ip:', ':account:']) {
      state.passwordLimited = scope
      assert.equal((await request(path, cookie, body)).status, 429)
    }
  }
  assert.equal(state.sent, 1)
  assert.equal(state.updates, 0)
})

await test('AAL1 login sets protected cookies and returns only MFA status', async t => {
  const { login, request } = fixture(t)
  const r = await login()
  assert.equal(r.status, 200)
  assert.equal(r.cookies.length, 2)
  for (const cookie of r.cookies) {
    assert.ok(['__Host-', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'].every(flag => cookie.includes(flag)))
    assert.ok(!cookie.includes('Domain='))
  }
  assert.deepEqual(JSON.parse(r.text), { aal: 'aal1', mfaRequired: true })
  assert.equal((await request('me', r.cookie)).text, r.text)
  assert.equal((await request('business', r.cookie)).status, 403)
})

await test('AAL2 profile and business access require continued authorization', async t => {
  const { login, request, state } = fixture(t)
  state.aal = 'aal2'
  const { cookie } = await login()
  assert.deepEqual(JSON.parse((await request('me', cookie)).text), {
    aal: 'aal2', mfaRequired: false, profile: { id: userId, fullName: 'Example Admin', role: 'SUPER_ADMIN' },
  })
  assert.equal((await request('business', cookie)).status, 200)
  state.active = false
  assert.equal((await request('business', cookie)).status, 403)
  assert.equal((await request('refresh', cookie)).status, 401)
  assert.equal((await request('me', cookie)).status, 401)
})

for (const [reason, change] of Object.entries({
  credentials: { invalid: true }, unconfirmed: { confirmed: false }, 'missing or inactive profile': { active: false },
  role: { role: 'OTHER' }, 'identity mismatch': { unexpectedId: true }, 'unknown assurance': { aal: 'unknown' },
})) {
  await test('generic login denial for ' + reason, async t => {
    const { login, state } = fixture(t)
    Object.assign(state, change)
    const r = await login()
    assert.equal(r.status, 401)
    assert.equal(r.cookies.length, 0)
    assert.deepEqual(JSON.parse(r.text), { error: 'Invalid credentials' })
    assert.equal(state.revoked, state.invalid ? 0 : 1)
  })
}

await test('missing, corrupted, expired and Supabase-rejected sessions', async t => {
  const { login, request, state } = fixture(t)
  assert.equal((await request('me')).status, 401)
  assert.equal((await request('refresh')).status, 401)
  const { cookie } = await login()
  assert.equal((await request('me', cookie + 'x')).status, 401)
  state.invalidUser = true
  assert.equal((await request('me', cookie)).status, 401)
  state.invalidUser = false
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 3601000)
  assert.equal((await request('me', cookie)).status, 401)
  assert.equal((await request('refresh', cookie)).status, 200)
})

await test('only one concurrent refresh wins and stale pairs cannot be reused', async t => {
  const { login, request, state } = fixture(t)
  const { cookie } = await login()
  const results = await Promise.all([request('refresh', cookie), request('refresh', cookie)])
  assert.deepEqual(results.map(r => r.status).sort(), [200, 401])
  const winner = results.find(r => r.status === 200)
  assert.ok(winner && winner.cookie !== cookie)
  assert.equal(results.find(r => r.status === 401)?.cookies.length, 0)
  assert.equal((await request('me', cookie)).status, 401)
  assert.equal((await request('refresh', cookie)).status, 401)
  assert.equal(state.exchanges, 1)
  assert.equal((await request('me', winner.cookie)).status, 200)
})

await test('refresh cannot independently upgrade an AAL1 session', async t => {
  const { login, request, state } = fixture(t)
  const { cookie } = await login()
  state.aal = 'aal2'
  assert.equal((await request('refresh', cookie)).status, 401)
  assert.equal((await request('business', cookie)).status, 401)
})

await test('rejected or unrotated refresh tokens fail closed', async t => {
  const { login, request, state } = fixture(t)
  for (const field of ['badRefresh', 'noRotation'] as const) {
    const { cookie } = await login()
    state[field] = true
    assert.equal((await request('refresh', cookie)).status, 401)
    assert.equal((await request('me', cookie)).status, 401)
    state[field] = false
  }
})

await test('new login replaces old session and logout revokes and expires both cookies', async t => {
  const { login, request, state } = fixture(t)
  const first = await login()
  const second = await login(first.cookie)
  assert.equal((await request('me', first.cookie)).status, 401)
  const out = await request('logout', second.cookie)
  assert.equal(out.status, 204)
  assert.equal(state.revoked, 2)
  assert.ok(out.cookies.length === 2 && out.cookies.every(v => v.includes('Max-Age=0')))
  assert.equal((await request('me', second.cookie)).status, 401)
  assert.equal((await request('logout')).status, 204)
})

await test('CSRF, untrusted origins, unexpected fields and excessive request size', async t => {
  const { request, state } = fixture(t)
  for (const route of ['login', 'logout', 'refresh']) {
    for (const extra of [{ Origin: 'https://evil.example' }, { Origin: '' }, { 'X-CSRF-Protection': '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
      assert.equal((await request(route, '', {}, extra)).status, 403)
    }
    assert.equal((await request(route, '', { ...credentials, role: 'SUPER_ADMIN', id: userId })).status, 400)
  }
  assert.equal((await request('login', '', credentials, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await request('login', '', { password: 'X'.repeat(9000) })).status, 413)
  assert.equal(state.attempts, 0)
})

await test('rate limiter stops login before credential exchange', async t => {
  const { login, state } = fixture(t)
  state.limited = true
  assert.equal((await login()).status, 429)
  assert.equal(state.attempts, 0)
})

await test('database failure is sanitized and the pending session is revoked', async t => {
  const { state, login } = fixture(t)
  state.outage = true
  const r = await login()
  assert.equal(r.status, 500)
  assert.equal(state.revoked, 1)
  assert.equal(r.cookies.length, 0)
})

await test('expired access token logout revokes the rotated session', async t => {
  const { login, request, state } = fixture(t)
  const { cookie } = await login()
  const now = Date.now()
  t.mock.method(Date, 'now', () => now + 3601000)
  assert.equal((await request('logout', cookie)).status, 204)
  assert.equal(state.exchanges, 1)
  assert.equal(state.revoked, 1)
  assert.equal((await request('refresh', cookie)).status, 401)
})

await test('failed upstream revocation still clears cookies and blocks the pair', async t => {
  const { login, request, state } = fixture(t)
  const { cookie } = await login()
  state.logoutError = true
  const r = await request('logout', cookie)
  assert.equal(r.status, 503)
  assert.ok(r.cookies.length === 2 && r.cookies.every(v => v.includes('Max-Age=0')))
  assert.equal((await request('me', cookie)).status, 401)
})

await test('seven-day lifetime cannot be extended by refresh', async t => {
  const { login, request, state } = fixture(t)
  const { cookie } = await login()
  const now = Date.now()
  let elapsed = 6 * 86400000
  t.mock.method(Date, 'now', () => now + elapsed)
  const renewed = await request('refresh', cookie)
  assert.equal(renewed.status, 200)
  elapsed += 86400001
  assert.equal((await request('refresh', renewed.cookie)).status, 401)
  assert.equal(state.exchanges, 1)
})

await test('a role change or loss of email confirmation blocks an already verified session', async t => {
  const { login, request, state } = fixture(t)
  state.aal = 'aal2'
  const { cookie } = await login()
  state.role = 'OTHER'
  assert.equal((await request('business', cookie)).status, 403)
  state.confirmed = false
  assert.equal((await request('me', cookie)).status, 401)
  assert.equal((await request('refresh', cookie)).status, 401)
})

await test('preflight is credentialed only for an exact allowed origin', async () => {
  const app = createApp()
  for (const caller of [origin, 'https://app.example.attacker.example', 'null']) {
    const res = await app.request('/api/auth/login', {
      method: 'OPTIONS',
      headers: { Origin: caller, 'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,X-CSRF-Protection' },
    }, { ALLOWED_ORIGINS: origin })
    assert.equal(res.status, caller === origin ? 204 : 403)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), caller === origin ? origin : null)
    assert.equal(res.headers.get('Access-Control-Allow-Credentials'), caller === origin ? 'true' : null)
  }
})

await test('missing origin and missing CSRF header are each rejected', async () => {
  const app = createApp()
  for (const omitted of ['Origin', 'X-CSRF-Protection']) {
    const h = new Headers(headers)
    h.delete(omitted)
    const res = await app.request('/api/auth/logout', { method: 'POST', headers: h, body: '{}' },
      { ALLOWED_ORIGINS: origin })
    assert.equal(res.status, 403)
    assert.equal(res.headers.get('Set-Cookie'), null)
  }
})
