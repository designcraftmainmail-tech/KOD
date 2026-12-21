import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { changePassword, MfaError, mfaStatus } from "../lib/auth";
import { validatePassword } from "../lib/validation";
import InputField from "./InputField";
import PasswordRequirements from "./PasswordRequirements";

const limited = "Too many attempts. Wait a minute before trying again.";
const uncertain = "We couldn’t confirm the change. Sign in again to check your password.";

function check(current: string, next: string, confirm: string) {
  const validation = validatePassword(next, confirm);
  const reuse = !!current && current === next;
  const valid = validation.valid && !!current && current.length <= 1024 && !reuse;
  return { validation, reuse, valid };
}

export default function ChangePasswordForm() {
  const form = useRef<HTMLFormElement>(null);
  const current = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLInputElement>(null);
  const otp = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const { state, verify, passwordReset } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [fields, setFields] = useState(() => check("", "", ""));
  const [currentError, setCurrentError] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [stepUp, setStepUp] = useState(false);
  const [codeReady, setCodeReady] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const discard = () => {
      form.current?.reset();
      setFields(check("", "", ""));
      setStepUp(false);
      setCodeReady(false);
      setTouched(false);
      setError("");
      setCurrentError("");
    };
    window.addEventListener("pagehide", discard);
    return () => window.removeEventListener("pagehide", discard);
  }, []);

  function validate() {
    const currentPassword = current.current?.value ?? "";
    const newPassword = password.current?.value ?? "";
    const confirmPassword = confirmation.current?.value ?? "";
    const result = check(currentPassword, newPassword, confirmPassword);
    setFields(result);
    setError("");
    return result.valid ? { currentPassword, newPassword, confirmPassword } : null;
  }

  function finish(message: string, success = false) {
    form.current?.reset();
    passwordReset();
    toast(success ? "success" : "error", message);
    void navigate("/login", { replace: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || currentError || state.status !== "authenticated") return;
    const body = validate();
    const code = otp.current?.value.replace(/\s/g, "") ?? "";
    if (!body || (stepUp && !/^\d{6}$/.test(code))) return;
    pending.current = true;
    setLoading(true);
    try {
      if (stepUp) {
        await verify(code);
        if (!form.current) return;
        setStepUp(false);
      }
      const result = await changePassword(state.profile.id, body);
      if (result === "changed") {
        finish("Password changed. Sign in with your new password.", true);
      } else if (result === "verify") {
        if (await mfaStatus() !== "verify") {
          setError("Complete authenticator setup at login before changing your password.");
          return;
        }
        setStepUp(true);
        requestAnimationFrame(() => otp.current?.focus());
      } else if (result === "incorrect") {
        if (current.current) current.current.value = "";
        validate();
        setCurrentError("Your current password is incorrect.");
        requestAnimationFrame(() => current.current?.focus());
      } else if (result === "expired") {
        finish("Your session ended. Please sign in again.");
      } else if (result === "rejected") {
        finish("The password update was rejected. Sign in again and choose another password.");
      } else if (result === "uncertain") {
        finish(uncertain);
      } else {
        setError(result === "limited" ? limited : result === "denied"
          ? "Unable to authorize this change. Sign in again."
          : "Check your password details and try again.");
      }
    } catch (reason) {
      if (reason instanceof MfaError) {
        if (reason.status === 401) finish("Verification expired. Please sign in again.");
        else if (reason.status === 429) setError(limited);
        else if (reason.status === 400 || reason.status === 409) {
          setError("Invalid or expired code. Enter a fresh code and try again.");
          requestAnimationFrame(() => otp.current?.focus());
        } else setError("Verification unavailable. Try again or sign in again.");
      } else {
        setError(uncertain);
      }
    } finally {
      if (otp.current) otp.current.value = "";
      setCodeReady(false);
      pending.current = false;
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="change-password-title" className="max-w-lg">
      <h2 id="change-password-title" className="text-xl font-medium">Change password</h2>
      <form ref={form} className="mt-6 grid gap-5 text-sm" method="post" noValidate onSubmit={submit} aria-busy={loading} data-private="">
        <div className={stepUp ? "hidden" : "grid gap-5"} inert={loading}>
          <InputField ref={current} label="Current password" type="password" autoComplete="current-password"
            required error={currentError || undefined} className="pr-12!"
            onBlur={event => {
              if (!event.currentTarget.value && !currentError) setCurrentError("Enter your current password.");
            }}
            onChange={event => {
              setCurrentError(event.currentTarget.value.length > 1024 ? "Current password is too long." : "");
              validate();
            }} />
          <div>
            <InputField ref={password} label="New password" type="password" autoComplete="new-password"
              required className="pr-12!" aria-describedby="requirements" onChange={validate}
              error={fields.reuse ? "Choose a password different from your current password." : undefined} />
            <PasswordRequirements validation={fields.validation} />
          </div>
          <InputField ref={confirmation} label="Confirm new password" type="password" autoComplete="new-password"
            required className="pr-12!" error={touched && !fields.validation.matches ? "Passwords don’t match." : undefined}
            onChange={() => { setTouched(true); validate(); }} onBlur={() => setTouched(true)} />
        </div>
        {stepUp && (
          <div className="grid gap-5" inert={loading}>
            <p>Enter a fresh six-digit code from your authenticator app to confirm this password change.</p>
            <InputField ref={otp} label="Verification code" inputMode="numeric" autoComplete="one-time-code"
              required spellCheck={false} className="tracking-[0.3em] tabular-nums"
              onChange={event => {
                setCodeReady(/^\d{6}$/.test(event.currentTarget.value.replace(/\s/g, "")));
                setError("");
              }} />
          </div>
        )}
        <p className="text-muted">Changing your password signs you out on all devices.</p>
        {error && <p className="text-red-300" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={loading} onClick={() => void navigate("/profile")}
            className="min-h-12 flex-1 cursor-pointer rounded-full bg-field px-5">Cancel</button>
          <button type="submit" disabled={loading || !fields.valid || !!currentError || (stepUp && !codeReady)}
            className="min-h-12 grow cursor-pointer rounded-full bg-white px-5 font-medium text-black disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? "Updating…" : stepUp ? "Verify and change password" : "Change password"}
          </button>
        </div>
      </form>
    </section>
  );
}
