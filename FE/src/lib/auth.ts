type Profile = { id: string; fullName: string; role: "SUPER_ADMIN" };

export type Session =
  | { status: "guest"; message?: string }
  | { status: "mfa"; aal: "aal1"; mfaRequired: true }
  | { status: "authenticated"; aal: "aal1" | "aal2"; mfaRequired: false; profile: Profile };

const unavailable = "Unable to verify your session. Check your connection and try again.";

function guest(message?: string): Session {
  return { status: "guest", message };
}

function failure(status: number): Session {
  if (status === 429) return guest("Too many attempts. Wait a minute and try again.");
  if (status === 403) return guest("Access denied. Check your account or contact your administrator.");
  return guest(unavailable);
}

type MfaPath = "mfa/status" | "mfa/enroll" | "mfa/challenge" | "mfa/verify";

type RecoveryPath = "forgot-password" | "reset-password";

async function request(path: "me" | "login" | "logout" | "refresh" | "change-password" | MfaPath | RecoveryPath, data = {}) {
  const post = path !== "me" && path !== "mfa/status";
  return fetch("/api/auth/" + path, {
    method: post ? "POST" : "GET",
    credentials: "include",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    ...(post && {
      headers: { "Content-Type": "application/json", "X-CSRF-Protection": "1" },
      body: JSON.stringify(data),
    }),
  });
}

function assurance(value: unknown) {
  if (!value || typeof value !== "object" || !("aal" in value) || !("mfaRequired" in value)) return;
  if (value.aal === "aal1" && typeof value.mfaRequired === "boolean") {
    return { aal: value.aal, mfaRequired: value.mfaRequired } as const;
  }
  if (value.aal === "aal2" && value.mfaRequired === false) {
    return { aal: value.aal, mfaRequired: false } as const;
  }
}

function isProfile(value: unknown): value is Profile {
  return !!value && typeof value === "object" &&
    "role" in value && value.role === "SUPER_ADMIN" &&
    "id" in value && typeof value.id === "string" && value.id.length > 0 &&
    "fullName" in value && typeof value.fullName === "string" && !!value.fullName.trim();
}

async function identify(response: Response): Promise<Session> {
  if (response.status === 401) return guest();
  if (response.status !== 200) return failure(response.status);
  const data: unknown = await response.json();
  const level = assurance(data);
  if (level?.mfaRequired) return { status: "mfa", aal: "aal1", mfaRequired: true };
  if (level && data && typeof data === "object" &&
      "profile" in data && isProfile(data.profile)) {
    const { id, fullName, role } = data.profile;
    return { status: "authenticated", aal: level.aal, mfaRequired: false, profile: { id, fullName, role } };
  }
  return guest(unavailable);
}

// A cookie exchange and the subsequent /me lookup must agree before access.
async function confirmSession(value: unknown): Promise<Session> {
  const expected = assurance(value);
  if (!expected) return guest(unavailable);
  const session = await identify(await request("me"));
  if (session.status !== "guest" &&
      (session.aal !== expected.aal || session.mfaRequired !== expected.mfaRequired)) return guest(unavailable);
  return session;
}

// Web Locks serialize cookie rotation across tabs. Re-read /me inside the
// lock so the next tab observes the first tab's replacement cookies.
let queue = Promise.resolve();
function exclusive<T>(operation: () => Promise<T>): Promise<T> {
  if (navigator.locks) return navigator.locks.request("kod-auth", operation);
  const result = queue.then(operation);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

let pending: Promise<Session> | undefined;

export function restoreSession(): Promise<Session> {
  pending ??= exclusive(async () => {
    const me = await request("me");
    if (me.status !== 401) return identify(me);
    const refreshed = await request("refresh");
    if (refreshed.status === 401) return guest();
    if (refreshed.status !== 200) return failure(refreshed.status);
    return confirmSession(await refreshed.json());
  }).catch(() => guest(unavailable)).finally(() => { pending = undefined; });
  return pending;
}

export function signIn(email: string, password: string): Promise<Session> {
  return exclusive(async () => {
    const result = await request("login", { email, password });
    if (result.status === 400 || result.status === 401) return guest("Incorrect email or password.");
    if (result.status !== 200) return failure(result.status);
    const session = await confirmSession(await result.json());
    if (session.status === "guest" && !session.message) {
      return guest("Your session could not be saved. Allow secure cookies and try again.");
    }
    return session;
  }).catch(() => guest(unavailable));
}

export function signOut() {
  return exclusive(async () => (await request("logout")).status === 204).catch(() => false);
}

export function requestRecovery(email: string) {
  return exclusive(async () => (await request("forgot-password", { email })).status);
}

export function resetPassword(code: string, newPassword: string, confirmPassword: string) {
  return exclusive(async () => (await request("reset-password", {
    code, newPassword, confirmPassword,
  })).status);
}

type PasswordChange = { currentPassword: string; newPassword: string; confirmPassword: string };
type ChangeResult = "changed" | "verify" | "incorrect" | "expired" | "limited" | "denied"
  | "invalid" | "rejected" | "uncertain";

export function changePassword(profileId: string, fields: PasswordChange): Promise<ChangeResult> {
  return exclusive(async (): Promise<ChangeResult> => {
    // Another tab may have switched accounts while the drawer was open.
    const me = await request("me");
    if (me.status === 429) return "limited";
    if (me.status >= 500) return "denied";
    const session = await identify(me);
    if (session.status !== "authenticated" || session.profile.id !== profileId) return "expired";
    const response = await request("change-password", fields);
    if (response.status === 204) return "changed";
    if (response.status === 401) return "expired";
    if (response.status === 429) return "limited";
    if (response.status >= 500) return "uncertain";
    const body: unknown = await response.json().catch(() => null);
    const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
    if (response.status === 403) return code === "RECENT_MFA_REQUIRED" ? "verify" : "denied";
    if (response.status === 400 && code === "INVALID_CURRENT_PASSWORD") return "incorrect";
    if (response.status === 400 && code === "UPDATE_REJECTED") return "rejected";
    return "invalid";
  });
}

export type Setup = { qrCode: string; secret: string };
export type Mode = "verify" | "restart" | "enroll";

export class MfaError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("Verification failed");
    this.status = status;
  }
}

async function mfaRequest(path: MfaPath, body = {}) {
  const response = await request(path, body);
  if (response.status !== 200) throw new MfaError(response.status);
  const value: unknown = await response.json();
  if (!value || typeof value !== "object") throw new MfaError(502);
  return value;
}

let checking: Promise<Mode> | undefined;
export function mfaStatus() {
  checking ??= exclusive(async (): Promise<Mode> => {
    const data = await mfaRequest("mfa/status");
    if ("mode" in data && (data.mode === "verify" || data.mode === "restart" || data.mode === "enroll")) {
      return data.mode;
    }
    throw new MfaError(502);
  }).finally(() => { checking = undefined; });
  return checking;
}

export function enrollMfa(): Promise<Setup> {
  return exclusive(async () => {
    const data = await mfaRequest("mfa/enroll");
    if (!("qrCode" in data) || typeof data.qrCode !== "string" ||
        !data.qrCode.startsWith("data:image/svg+xml;charset=utf-8,") ||
        !("secret" in data) || typeof data.secret !== "string" ||
        !/^[A-Z2-7]{16,128}={0,6}$/.test(data.secret)) throw new MfaError(502);
    return { qrCode: data.qrCode, secret: data.secret };
  });
}

export function verifyMfa(code: string): Promise<Session> {
  return exclusive(async () => {
    const challenge = await mfaRequest("mfa/challenge");
    if (!("challengeId" in challenge) || typeof challenge.challengeId !== "string") throw new MfaError(502);
    const verified = await mfaRequest("mfa/verify", { challengeId: challenge.challengeId, code });
    if (assurance(verified)?.aal !== "aal2") throw new MfaError(502);
    return confirmSession(verified);
  });
}
