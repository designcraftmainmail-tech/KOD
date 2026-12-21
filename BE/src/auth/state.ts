export const lifetime = 7 * 24 * 60 * 60
export const recoveryLifetime = 900
type Challenge = { id: string; factor: string; expires: number }
export type SessionState = {
  digest: string
  expires: number
  rotating: boolean
  enrollment?: string
  challenge?: Challenge
}
export type Change =
  | { action: 'open' | 'recovery' | 'check' | 'claim' | 'close'; digest: string }
  | { action: 'rotate'; digest: string; next: string }
  | { action: 'setup'; digest: string; factor: string }
  | { action: 'challenge'; digest: string; challenge: Challenge; enrolling: boolean }
  | { action: 'verify'; digest: string; id: string; factor: string }
  | { action: 'retry'; digest: string }

export interface Guard {
  change(command: Change): Promise<boolean>
  account(command: AccountCommand): Promise<number>
}

export type AccountCommand = { action: 'read' } | { action: 'lock'; key: string; expected: number } |
  { action: 'release'; key: string }
export type Barrier = { cutoff: number; key?: string; until?: number }

// Separate per-user objects hold only the revocation cutoff and a bounded write lock.
export function barrier(state: Barrier, cmd: AccountCommand, now: number) {
  const locked = (state.until ?? 0) > now
  if (cmd.action === 'read') return locked ? null : state
  if (cmd.action === 'lock') {
    if (locked || cmd.expected !== state.cutoff) return null
    return { key: cmd.key, cutoff: now + 60000, until: now + 60000 }
  }
  if (!locked || state.key !== cmd.key) return null
  return { cutoff: now }
}

// undefined rejects the request, null removes a session.
export function transition(state: SessionState | undefined, cmd: Change, now: number) {
  if (cmd.action === 'open' || cmd.action === 'recovery') {
    const ttl = cmd.action === 'open' ? lifetime : recoveryLifetime
    return state ? undefined : { digest: cmd.digest, expires: now + ttl * 1000, rotating: false }
  }
  if (!state || state.expires <= now || state.digest !== cmd.digest) return
  if (cmd.action === 'close') return null
  if (cmd.action === 'rotate') {
    if (!state.rotating || cmd.next === cmd.digest) return
    return { digest: cmd.next, expires: state.expires, rotating: false }
  }
  if (cmd.action === 'retry') return state.rotating ? { ...state, rotating: false } : undefined
  if (state.rotating) return
  if (cmd.action === 'setup') {
    return { digest: state.digest, expires: state.expires, rotating: false, enrollment: cmd.factor }
  }
  if (cmd.action === 'challenge') {
    if (cmd.enrolling && state.enrollment !== cmd.challenge.factor) return
    return { ...state, challenge: cmd.challenge }
  }
  if (cmd.action === 'verify') {
    const pending = state.challenge
    if (!pending || pending.expires <= now || pending.id !== cmd.id || pending.factor !== cmd.factor) return
    const claimed = { ...state, rotating: true }
    delete claimed.challenge
    return claimed
  }
  return cmd.action === 'claim' ? { ...state, rotating: true } : state
}
