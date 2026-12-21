import { DurableObject } from 'cloudflare:workers'
import { barrier, transition, type AccountCommand, type Barrier, type Change, type Guard, type SessionState } from './state.ts'

export class SessionGuard extends DurableObject implements Guard {
  async account(command: AccountCommand) {
    return this.ctx.storage.transaction(async (tx) => {
      const current = await tx.get<Barrier>('barrier') ?? { cutoff: 0 }
      const next = barrier(current, command, Date.now())
      if (!next) return -1
      if (next !== current) await tx.put('barrier', next)
      return next.cutoff
    })
  }

  async change(command: Change) {
    const storage = this.ctx.storage
    return storage.transaction(async (tx) => {
      const current = await tx.get<SessionState>('session')
      const next = transition(current, command, Date.now())
      if (next === undefined) return false
      if (next === null) {
        await tx.delete('session')
        await tx.deleteAlarm()
      } else if (next !== current) {
        await tx.put('session', next)
        if (!current) await tx.setAlarm(next.expires)
      }
      return true
    })
  }

  async alarm() {
    await this.ctx.storage.deleteAll()
  }
}
