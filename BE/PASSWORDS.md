# Password recovery and password changes

All routes are under /api/auth. Use HTTPS and the same browser and origin
throughout the flow. Preserve the existing [authentication rules](AUTH.md).
Send credentials in JSON over TLS only. Never put passwords, cookies, PKCE
verifiers, authenticator codes or Auth tokens in logs, analytics or tickets.

## HTTP contract

All three routes require POST, Content-Type application/json, a browser
Origin matching ALLOWED_ORIGINS and X-CSRF-Protection set to 1. Include
cookies. The 8 KiB limit applies. Extra fields and query strings fail.
All responses use Cache-Control no-store.

| Route | Exact JSON fields | Success |
| --- | --- | --- |
| /forgot-password | email | 202 with a generic message, independent of account existence or mail acceptance |
| /reset-password | code, newPassword, confirmPassword | 204, cookies expired, fresh login required |
| /change-password | currentPassword, newPassword, confirmPassword | 204, cookies expired, fresh login required |

Use the PKCE authorization code from the recovery redirect for code. Never
send an access token, refresh token or raw email verification link here.
The strict schema rejects extra fields, including the retired totp field,
before claiming the recovery verifier. No factors are added, removed or disabled.

### Password rules

Reset and authenticated change use the same password schema. Use at least
8 Unicode characters including an uppercase letter, a lowercase letter
and a special character (Unicode punctuation or symbol). Digits are
optional. Leading and trailing whitespace does not count toward the minimum.
The full original password must fit within 72 UTF-8 bytes.
The original password is preserved exactly. Confirmation must match.
Both password forms check each rule while typing and disable submission until
all rules pass and the confirmation matches. The change endpoint rejects the
current password as the new one. Enable Supabase's current-password
requirement where available as defense in depth.

Check [Supabase password settings](https://supabase.com/docs/guides/auth/password-security)
in the project's email provider configuration. A minimum above eight, a
mandatory digit or a narrower symbol set can reject a KOD-valid password.
For exact compatibility use an eight-character minimum and avoid provider
presets requiring digits. Keep leaked-password protection if available.
Public Auth settings do not establish the project's effective password policy.

## Change password from the profile menu

Open the avatar menu and select **Profile**. Choose **Change password**
in the profile sidebar to open the inline form. Enter the current
password and the new password twice. The three visibility controls work
independently. The shared checklist validates the new password. The API
also rejects reuse of the current password.

The client rechecks /me against the profile that opened the form and
sends only currentPassword, newPassword and confirmPassword to the change
endpoint. A 403 with code RECENT_MFA_REQUIRED prompts for a fresh code
using the existing challenge and verify routes. After the rotated cookies
are confirmed by /me, the form resubmits the change. A rejected code
can be retried with a fresh challenge. No passwords enter browser storage.

Production requires AAL2 and an MFA event within five minutes. Only
`pnpm dev` with MFA_REQUIRED=false permits AAL1 for an account without
any factors. The Worker checks the factor list again during password
reauthentication. Pending setup blocks the exception. Finish enrollment
with MFA_REQUIRED=true if necessary. Supabase has the final say on every
update. No administrative password-write credential is used.

For acceptance testing, use a disposable active administrator and a second
signed-in browser profile. Test an incorrect password, mismatched confirmation
and reuse first. Wait over five minutes after MFA to test re-verification.
After success, confirm both sessions lose access, the old password fails
and the new password follows the configured login MFA policy. Separately
test local AAL1 with a different account that has never enrolled.

### Failure responses

- 400 covers bad fields, expired or spent recovery codes, wrong current
  password and rejected updates. Start a new recovery after a failed exchange.
  On change, INVALID_CURRENT_PASSWORD allows correction in the form.
  UPDATE_REJECTED means the provider declined a write after session
  invalidation. Sign in again before another attempt.
- 409 indicates that self-service recovery is unavailable. Contact an
  administrator. Repeating the same email flow cannot raise assurance.
- 401 means missing or invalid authentication for a password change.
  403 covers CSRF, origin, profile, role and assurance denials. AAL2 must
  include a verified MFA event from the last five minutes. Refreshing a JWT
  does not reset this timer. The current password is verified in the same
  request by a separate password sign-in for the server-verified email.
  Its user ID must match and its session is immediately revoked.
- 413 and 415 cover size and media type. Local 429 includes Retry-After. Each
  operation permits three attempts per 60 seconds per IP and separately
  per normalized email, verifier fingerprint or authenticated user ID.
  Limits are approximate per Cloudflare location. Keep provider protections.
- 5xx means the operation or revocation could not be confirmed. A password
  may already have changed. Try a fresh login, check the provider and
  revoke outstanding sessions administratively if needed. Never retry a
  consumed recovery code.

## Provider limitation

[Supabase Auth v2.200.0's user update handler](https://github.com/supabase/auth/blob/v2.200.0/internal/api/user.go#L106-L110)
requires AAL2 for password updates when MFA is enabled. An AAL1 recovery
session cannot satisfy this check. KOD submits the update only with the
recovery user's access token. It maps an insufficient_aal denial to 409,
closes the temporary session and leaves the password and factors unchanged.
The existing pre-write revocation barrier can invalidate KOD sessions even
on a rejected update. The link is spent. No privileged fallback is used.
The reset page shows the additional verification message on this 409.
Changing password complexity or requesting another link cannot resolve it.

- If the current password is known, sign in, complete MFA and use the
  authenticated change endpoint with fresh proof.
- If the password is forgotten and the device is available, a provider-native
  recovery flow would need to [challenge and verify the existing factor](https://supabase.com/docs/guides/auth/auth-mfa/totp)
  on the recovery session before submitting the update. The current
  two-field email-only flow does not implement that step. A different
  session's AAL2 status cannot be transferred to the recovery session.
- If the device is lost, follow the [lost device procedure](AUTH.md#lost-device-procedure).
  Escalate to a trusted administrator for independent identity verification.
  Never remove a working factor to retry.

## Supabase and SMTP configuration

If Gmail SMTP is already configured, keep it and skip the alternative
Brevo setup below. Start with section 4. No SMTP secret belongs in FE.

### 1. Verify a sending identity

1. In Brevo, check that transactional sending is enabled and that the
   account remains within its free allowance. Use a mailbox you control
   on the client domain, preferably dedicated to transactional messages.
2. Open Settings → Senders, Domains & Dedicated IPs → Domains. Add the
   sending domain. Choose automatic authentication if supported or copy
   Brevo's exact verification, DKIM and DMARC records to the DNS provider.
   Use the supplied record types, hostnames and values. Coordinate with the
   domain owner before modifying existing DMARC policy. Do not publish a
   second DMARC record or replace existing mail records blindly.
3. Allow DNS propagation. Return to Brevo, verify and check authentication
   status. Under Senders add the sender name and email. Complete the mailbox
   verification code or link if prompted. A verified mailbox alone does
   not establish domain authentication.
4. Disable click tracking and link rewriting for Auth email. Check the
   received link destination. Email scanners may consume one-time links.

See [Brevo domain authentication](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-code-DKIM-DMARC).

### 2. Generate the SMTP key

In Brevo open Settings → SMTP & API → SMTP. Record the SMTP login shown
there. Generate a new SMTP key named for this project and environment.
Save it immediately in the team's approved secret manager. Use a different
key per environment. Do not use the account password or an HTTP API key.
Never put this secret in BE, FE, Wrangler, a shell command or chat.
When rotating, configure and test the replacement before deleting the old key.

See [Brevo SMTP keys](https://help.brevo.com/hc/en-us/articles/7959631848850-Create-and-manage-your-SMTP-keys)
and [SMTP relay settings](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP).

### 3. Configure hosted Supabase Auth

In the intended Supabase project open Authentication → Emails → SMTP
Settings and enable custom SMTP. Use the verified sender address and name.

| Supabase field | Value |
| --- | --- |
| Host | smtp-relay.brevo.com |
| Port | 587 with STARTTLS |
| Username | SMTP login displayed by Brevo |
| Password | Dedicated Brevo SMTP key |
| Minimum interval per user | Start with 60 seconds |

Save the settings. Review Authentication → Rate Limits and the sending
limits on both accounts. Keep signup and anonymous access off. Confirm
the email provider is enabled. Do not disable TLS verification. Supabase
sends mail directly, so no Brevo binding or API dependency is needed.

See [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

### 4. Configure redirect destinations

Use separate development and production projects where possible. In
Authentication → URL Configuration set Site URL to the intended frontend
origin and add only the exact recovery URL under Redirect URLs. Remove
unused wildcards. Use the same origin for the initial request, callback
page and same-origin API proxy. Avoid switching between localhost and
127.0.0.1, or between browsers.

For the local Vite origin, configure BE/.dev.vars as follows.

```dotenv
ALLOWED_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
RECOVERY_REDIRECT_URL="http://localhost:5173/reset-password"
```

Use a secure localhost context that accepts Secure cookies or run a
local HTTPS proxy and update both settings and the Supabase allowlist.
For production set ALLOWED_ORIGINS to the actual trusted HTTPS frontend
origin and RECOVERY_REDIRECT_URL to that exact origin followed by
/reset-password. Omit query, fragment and trailing slash. Keep localhost
out of production. The backend never reads a client redirect parameter.
Recovery fails closed if these settings disagree.

### 5. Set the recovery email template

In Authentication → Emails → Templates → Reset Password, set a clear
subject such as “Reset your KOD password”. Save this HTML after adjusting
the display name if needed.

```html
<p>We received a request to reset your KOD password.</p>
<p>Open this link in the browser where you requested it within 15 minutes.</p>
<p><a href="{{ .ConfirmationURL }}">Reset my password</a></p>
<p>If you did not request this, ignore this email. Never share the link or your authenticator code.</p>
```

Use Supabase's [confirmation URL template variable](https://supabase.com/docs/guides/auth/auth-email-templates).
It directs the user to Supabase's verification endpoint and uses the
backend-supplied redirect. Do not construct an implicit token link or
substitute a raw OTP. Configure a short email token lifetime in Auth.
The 15-minute application window starts at the request. The provider's
code lifetime after clicking may be shorter.

### 6. Test email delivery safely

1. Use a staging project with a disposable, confirmed, active administrator
   without enrolled factors for the success case. Set MFA_REQUIRED=true.
   Start BE with `pnpm dev` and FE with `npm run dev`.
   Keep an existing test session open in another browser profile for
   revocation testing. Never reset the real administrator for this test.
2. From the login page select Forgot password and submit the test
   email. Confirm 202 and a Secure HttpOnly recovery cookie. Do not copy
   its value. Repeat for an unknown email in a separate browser profile.
   Expect identical status and body. Sending again in the same browser
   replaces its verifier.
3. Check Gmail inbox and spam, the sender mailbox for delivery failures,
   and Supabase Auth events for SMTP errors. Check sender
   alignment, DKIM and DMARC. Do not export messages or log secret URLs.
   A 202 response alone does not prove delivery.
4. Open the newest link within 15 minutes in the same browser profile.
   Avoid Gmail's embedded browser. Confirm the URL becomes /reset-password
   without a query. Reloading discards the in-memory code. The 60-second
   resend timer stores only its deadline in session storage.
5. Enter the new password twice. These are the only two fields.
   Local validation and HTTP 429 allow corrections on the same page.
   On an uncertain network or 5xx result try signing in before retrying.
   On success expect 204, no tokens and cleared
   cookies. Verify that other sessions can no longer call /me or /refresh
   and that a second submission fails. Sign in afresh and verify that
   business access still requires AAL2. Complete first-time enrollment.
6. Test a separate disposable account with an enrolled factor. Expect
   409 on a provider assurance denial. Confirm the original password
   and enrolled factor still work at login. Do not save or export links.
   For change-password, use the current password within five
   minutes of TOTP verification. If stale, sign in again or repeat the
   authenticated challenge and verify flow in AUTH.md. Refresh does not
   renew MFA recency. Use the profile menu for authenticated changes.
   Use the lost device procedure in AUTH.md if the factor is unavailable.

## Security boundaries

Serve the SPA at /reset-password on direct navigation. Configure the host
to return Cache-Control no-store and Referrer-Policy no-referrer there,
as in local Vite. Suppress query logging at the host, proxy and CDN before
accepting real traffic. The initial request reaches them before JavaScript
can remove the query. Disable analytics, request body logging and session
recording on authentication pages.

Forgot-password sends a random PKCE S256 challenge via Supabase Auth.
The verifier lives in a Secure, HttpOnly, SameSite Strict, host-only cookie
named __Host-kod-recovery. Only a digest and expiry are retained in a
separate Durable Object namespace within the existing binding. The Worker
uses waitUntil so SMTP errors and response times are not account signals.
Provider delivery failures are intentionally invisible to callers.

Reset-password performs the code exchange server-side, once, with that
verifier. It checks Supabase's authenticated user, token expiry, recovery
AMR, confirmed email and active administrator profile. The recovery session
never enters the normal login guard or crosses into frontend JavaScript.
There is no additional callback API. The frontend receives only a short-lived
authorization code. No password or recovery token goes into application tables.

Each password write first locks a user-specific Durable Object and changes
the session namespace. Sessions on all devices become unusable even if a
provider JWT is still cryptographically valid. A 60-second lock timeout
handles an interrupted write. Previously issued requests already in flight
cannot be recalled. Even a failed write may require fresh login. The
backend requests global Supabase logout after the password update. Revocation
and the password update are separate operations. Direct third-party JWT
consumers can accept a previously issued JWT until expiry. Keep bearer
tokens confidential and provider lifetimes short.

Production PostgreSQL TLS remains a separate rollout requirement described
in [AUTH.md](AUTH.md). The local Supabase CA configuration is unchanged.
Do not disable certificate or hostname verification. No production SMTP
credentials, email delivery, password updates or deployment are tested by
the automated suite.
