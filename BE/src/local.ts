import { createApp } from './app.ts'
export { SessionGuard } from './auth/SessionGuard.ts'

// Only scripts/dev.ts supplies this compile-time constant. Even selecting
// this entry point without the launcher must leave the strict policy intact.
declare const __KOD_LOCAL_WORKER__: unknown
const local = typeof __KOD_LOCAL_WORKER__ !== 'undefined' && __KOD_LOCAL_WORKER__ === true
export default createApp(undefined, local ? 'local' : 'deployed')
