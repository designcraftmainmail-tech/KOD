import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import process from 'node:process'

const args = process.argv.slice(2)
if (args.some(arg => /^(?:--(?:remote|ip|no-local|define)|-r)(?:=|$)/.test(arg))) {
  throw new Error('The local Worker must run on loopback with remote execution disabled.')
}
// This build flag is never read from a Worker binding or a request.
// Miniflare forwards this additional trust root to local workerd.
const dev = spawn(process.execPath, [
  resolve('node_modules/wrangler/bin/wrangler.js'),
  'dev', 'src/local.ts', '--local', '--ip', '127.0.0.1',
  '--define', '__KOD_LOCAL_WORKER__:true', ...args,
], {
  stdio: 'inherit',
  env: { ...process.env, NODE_EXTRA_CA_CERTS: resolve('supabase-ca.crt') },
})
dev.once('exit', (code) => { process.exitCode = code ?? 1 })
