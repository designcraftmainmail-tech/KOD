# Authentication and mandatory MFA

## Calling the API

See [password management](PASSWORDS.md) for recovery, password changes
and account-wide revocation.

Use a same-origin proxy for /api. Preserve Origin, all Cookie values
and each Set-Cookie header separately. Forward only over TLS. Never cache these
routes or log request bodies, authentication headers or cookies. Use
credentials: 'include' in same-origin fetch calls. Never put credentials in a URL.

Every POST requires an exact allowed Origin, Content-Type application/json
and X-CSRF-Protection set to 1. Browsers supply Origin. The custom header
forces preflight for cross-origin scripts. Cross-site Fetch Metadata is
rejected. Use only trusted HTTPS origins in production. Do not include
local development origins in production ALLOWED_ORIGINS. No query parameters
are accepted. JSON must be an object without extra fields, at most 8 KiB.

| Method and path | Request | Success |
| --- | --- | --- |
| POST /api/auth/login | email (max 254), password (1–1024 characters) | 200, assurance status and two new cookies |
| POST /api/auth/refresh | `{}` and both cookies | 200, assurance status and rotated cookies |
| POST /api/auth/logout | `{}` | 204, both cookies expired |
| GET /api/auth/me | Both cookies | 200, assurance status, plus profile when business access is permitted |

The aal field always reports the verified assurance level. mfaRequired
indicates whether another verification step is needed for business access.
Normal responses are `{"aal":"aal1","mfaRequired":true}` and
`{"aal":"aal2","mfaRequired":false}`. When access is permitted, /me includes
`profile` with `id`, `fullName` and `role`. No response body contains tokens.
Passwords are sent only to Supabase Auth. Login email is trimmed and
lowercased. Passwords are left unchanged.

Errors use `{"error":"..."}`. Expect 400 for invalid fields or JSON, 401
for rejected login or session, 403 for CSRF, origin or authorization
failure, 413 for size, 415 for media type, 429 with Retry-After for local
throttling, and sanitized 5xx responses for internal failures. Logout can
return 503 when provider revocation fails. A valid logout request always
expires the browser cookies. Every response uses Cache-Control: no-store.

## Session and authorization boundary

- __Host-kod-access and __Host-kod-refresh are host-only, Secure, HttpOnly,
  SameSite=Strict and Path=/. Both are retained for up to seven days per
  issuance so an expired access token can still identify its matching
  refresh token. Access is denied at the JWT expiration time. The server
  enforces an absolute seven-day limit from login, including after rotation.
- Login obtains a fresh Supabase session, verifies the exact access token
  with getUser and checks the JWT subject against that result. The account
  must have confirmed email, be non-anonymous and have an active SUPER_ADMIN
  row in the same project. The PostgreSQL lookup uses the verified identity
  in a parameterized transaction-local setting. RLS enforces is_active.
- Use the middleware in src/middleware/auth.ts. Register business routes
  after the default gate in src/app.ts. Each request rechecks the token,
  profile, role and effective MFA policy. Decoded JWT fields alone never
  authorize access. All business routes must use requireBusinessAccess.
  Use requireSecurityAccess for AAL2-only operations. Password changes
  additionally check recent MFA with the narrow local exception below.
  Refresh preserves the actual AAL.
- One SQLite-backed Durable Object per Supabase session stores a SHA-256
  fingerprint of the pair, absolute expiry and rotation state. Raw tokens
  are never stored in it. A transaction claims a pair before refreshing.
  One caller wins. Old, mismatched or unrecognized pairs cannot refresh
  through this API. Serialize refresh in the browser across tabs and avoid
  refresh during logout. A competing 401 should not overwrite newer cookies.
  A claimed refresh interrupted before completion can require a fresh login.
  Keep Supabase rotation and reuse detection enabled. This guard covers
  these Worker endpoints only. A stolen bearer token may remain valid
  directly at Supabase until expiry. Do not expose other data paths.
- Logout removes the current pair before revoking the Supabase session
  with local scope. Other devices retain their own sessions. With an
  expired JWT it tries a refresh first. Provider outages or missing
  cookies may prevent remote revocation. Treat 503 as incomplete revocation.
- LOGIN_LIMIT uses separate SHA-256 keys for the Cloudflare client IP and
  normalized email, each limited to 8 requests per 60 seconds per location.
  The IP check precedes parsing. Cloudflare limits are approximate and
  regional. Keep Supabase's own protection enabled. Only trust the
  Cloudflare-injected client IP. A proxy must preserve its integrity.

## Local development MFA switch

Run `pnpm dev` from BE after editing the Git-ignored `.dev.vars`.
Restart the Worker and reload the frontend whenever the value changes.
Use only isolated development accounts and data. Keep both dev servers
on loopback and never expose a password-only server through a tunnel.

| MFA_REQUIRED | Local launcher | Deployment entry, including staging and preview |
| --- | --- | --- |
| false | Password-only business access for active Super Admins | MFA required |
| true or absent | MFA required | MFA required |
| Any other value, including blank | API configuration rejected | API configuration rejected |

The example file opts in to local password-only access. Set
`MFA_REQUIRED=true` before testing enrollment, verification or a full
post-recovery login. Invalid values produce a sanitized 500 before
authentication proceeds. Use the exact lowercase strings.

The launcher runs Wrangler locally on 127.0.0.1 with src/local.ts and a
dev-only build constant. Wrangler's normal entry src/index.ts always uses
the deployed policy, including bare wrangler dev and every deployment
using wrangler.jsonc. Worker bindings alone cannot select the local runtime.
Do not change the deployment entry or copy development build flags into CI.

With the local exception, login, refresh and /me return
`{"aal":"aal1","mfaRequired":false}` for password sessions. Only /me
adds the authorized profile. The frontend checks the exchange against /me.
The exception grants no AAL2 claims, removes no factors and leaves recovery
unchanged. For password changes only, a local AAL1 session may use a
fresh current-password proof if the account has no factors. Even pending
enrollment blocks this path. Re-enabling MFA blocks AAL1 business
requests immediately on the next backend check, including existing sessions.
There is no frontend switch.

## Password recovery

The reset form submits the PKCE code and matching new passwords. Recovery
does not challenge, replace or remove any factor. Supabase can decline the
update because the recovery session lacks AAL2, even in local development.
See [provider limitation](PASSWORDS.md#provider-limitation). A successful
reset invalidates sessions and redirects to login. Normal login follows
the configured MFA policy. Deployed password changes require AAL2,
recent MFA and the current password. Both endpoints enforce the
[same new password rules](PASSWORDS.md#password-rules). A provider
insufficient_aal rejection is a separate assurance check and produces
HTTP 409 in KOD after the recovery exchange.

## Mandatory authenticator verification

Enable [Supabase TOTP enrollment and verification](https://supabase.com/docs/guides/auth/auth-mfa/totp)
for the project. Keep public signup and anonymous login off. No SMTP, new
database grants, frontend Supabase client or additional secrets are needed.
Use one verified TOTP factor per admin. If several exist, the backend uses
the first verified TOTP in the provider response. Other factor types alone
cannot grant access through this flow.

All four routes require both cookies, confirmed identity and an active
SUPER_ADMIN profile. Use the same Origin, JSON and CSRF rules as login.

| Route under /api/auth/mfa | Request | Success |
| --- | --- | --- |
| GET /status | No body | aal and mode (enroll, restart or verify) |
| POST /enroll | {} | qrCode (SVG image data URL) and secret (Base32) |
| POST /challenge | {} | challengeId and expiresAt (Unix milliseconds) |
| POST /verify | challengeId and code as a six-digit string | aal2, mfaRequired false and two rotated HttpOnly cookies |

Enrollment requires an AAL1 password event within ten minutes and no
verified factors. Explicit restart discards only an unverified KOD
Authenticator entry. Reloading cannot recover a secret. Never capture
request or response bodies, record the screen, or run analytics/session
replay on authentication pages. Manual copying places a secret on the
system clipboard. Prefer scanning and avoid synced clipboard history.

The Worker serializes factor changes per user. The session guard binds
one challenge to a factor, cookie pair and session for at most 120 seconds.
Submission consumes it even on incorrect codes. Get a fresh challenge on
each attempt. A successful exchange must preserve subject, session ID and
account cutoff, rotate refresh credentials and confirm the verified factor
and AAL2 identity. The UI then checks /me. Old cookie pairs fail closed.
An existing AAL2 session can challenge and verify again for recent MFA.

400 indicates malformed input or invalid/expired proof, 409 a stale or
conflicting operation. Restart incomplete setup if needed. For 401/403
sign in again or contact an administrator. On 503 recheck session status.
MFA_LIMIT (namespace 41203) allows five attempts per operation per minute
per IP and account per location. Wait at least 60 seconds on 429.

### Manual acceptance

1. Run the Worker and FE development servers on the configured same origin
   through Vite's /api proxy. Use a controlled test administrator with a
   confirmed email, active profile, no factors and a time-synced phone.
2. Log in and open /dashboard directly. Expect /mfa-required. Begin setup,
   reload before verifying, and restart. Discard the previous app entry.
3. Scan with Google Authenticator or Microsoft Authenticator (Other account).
   Alternatively use the manual key as a time-based key. Try a wrong code,
   then paste a current code. Confirm /me shows AAL2 and dashboard opens.
4. Refresh the page and check access after access-token expiry. Sign out,
   sign in again and expect code entry without setup. Back to login must
   sign out and block direct dashboard access. Repeat with the other app
   using a different test account. Never remove a working factor for a test.
5. Verify password changes within and outside the five-minute window on a
   disposable account. Check PASSWORDS.md for recovery and revocation.

### Lost device procedure

1. Open a restricted incident record. Have a trusted database administrator
   deactivate the exact profile by UUID. Block further sign-ins and revoke
   all provider sessions using approved administrator tools. Confirm denial.
2. Require independent proof using a previously registered organizational
   contact and a second authorized approver. Email access or a password
   reset alone is insufficient. Keep the account locked if proof fails.
3. Confirm application sessions have expired or been invalidated, including
   the seven-day guard lifetime if no trusted cutoff operation is available.
   Keep the profile disabled during containment. Secure the mailbox and
   rotate compromised credentials via approved provider administration.
4. Only then have a privileged operator remove the identified lost factor
   through audited Supabase administration. Never distribute admin keys.
   Coordinate a supervised reactivation and immediate new enrollment with
   the verified owner. Disable again if interrupted. Confirm a second
   login requires the new authenticator and review access logs. Record
   approvals and timestamps without secrets. There is no app reset route.

## Local checks and rollout

Run `pnpm dev` from BE. This supplies supabase-ca.crt to local Wrangler
via NODE_EXTRA_CA_CERTS for the development subprocess only. Use an HTTPS
proxy or a browser that permits Secure cookies on localhost. Plain HTTP
on a LAN address will not work. Keep migration credentials out of Wrangler.

Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm dry-run`.
Tests run with Node's test runner, real Hono routing and Supabase client,
stubbed Auth HTTP responses, synthetic profile results, a fake limiter
and the session state transition logic. They never use account credentials.

The Wrangler sessions-v1 entry declares a new SQLite Durable Object class
on first deployment. It does not alter PostgreSQL. Confirm each
rate-limit namespace ID is unused by unrelated
limiters in the target account. Check free-tier quotas before rollout.
The application fails closed if required bindings are unavailable.

Hosted Worker sockets have a different trust store from local Wrangler.
The Supabase pooler certificate requires its private CA. A successful dry
run does not validate the deployed TLS path. Do not turn off certificate
or hostname verification.
