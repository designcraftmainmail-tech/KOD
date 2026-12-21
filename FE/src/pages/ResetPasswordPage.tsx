import PasswordRequirements from "../components/PasswordRequirements";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import AuthLoader from "../components/AuthLoader";
import InputField from "../components/InputField";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import { resetPassword } from "../lib/auth";
import { hasRecoveryCode, takeRecoveryCode } from "../lib/recovery-link";
import { validatePassword } from "../lib/validation";

const invalidLink = "This link is missing, expired or already used. Request a new link and open it in the same browser.";
const rejected = "We couldn’t reset your password. Request a new link and open it in the same browser.";
const assisted = "Your account requires additional verification. An email link alone can’t reset your password. Contact your administrator for help.";
const uncertain = "We couldn’t confirm the reset. Try signing in with your new password before requesting another link.";
const primary = "mt-5 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200";

export default function ResetPasswordPage() {
  const { passwordReset } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const code = useRef<string | undefined>(undefined);
  const password = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const [failure, setFailure] = useState(() => hasRecoveryCode() ? "" : invalidLink);
  const [loading, setLoading] = useState(false);
  const [validation, setValidation] = useState(() => validatePassword("", ""));
  const [confirmationTouched, setConfirmationTouched] = useState(false);

  function checkFields() {
    const next = password.current?.value ?? "";
    const confirm = confirmation.current?.value ?? "";
    const result = validatePassword(next, confirm);
    setValidation(result);
    return { next, confirm, valid: result.valid };
  }

  useEffect(() => {
    code.current ??= takeRecoveryCode();
    function discard() {
      code.current = undefined;
      for (const field of [password, confirmation]) {
        if (field.current) field.current.value = "";
      }
      setFailure(invalidLink);
    }
    window.addEventListener("pagehide", discard);
    return () => window.removeEventListener("pagehide", discard);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !code.current) return;
    const { next, confirm, valid } = checkFields();
    if (!valid) return;
    pending.current = true;
    setLoading(true);
    const authorization = code.current;
    code.current = undefined;
    try {
      const status = await resetPassword(authorization, next, confirm);
      if (status === 204) {
        passwordReset();
        toast("success", "Password reset. Log in with your new password.");
        void navigate("/login", { replace: true });
      } else if (status === 409) {
        setFailure(assisted);
      } else if (status === 429) {
        // The backend throttles before claiming the one-time verifier.
        code.current = authorization;
        toast("error", "Wait a minute, then try again.");
      } else {
        setFailure(status >= 500 ? uncertain : rejected);
      }
    } catch {
      setFailure(uncertain);
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-[20.75rem]" aria-busy={loading} inert={loading}>
      <h1 className="text-center text-base font-semibold text-white">Reset Password</h1>
      {failure ? (
        <>
          <p role="alert" className="mt-2 text-center">{failure}</p>
          {failure !== assisted && <Link to="/forgot-password" replace className={primary}>Request a new link</Link>}
        </>
      ) : (
        <form method="post" noValidate onSubmit={submit} className="mt-5 space-y-5" data-private="">
          <div>
            <InputField ref={password} label="New password" type="password" autoComplete="new-password"
              required aria-describedby="requirements" onChange={checkFields} />
            <PasswordRequirements validation={validation} />
          </div>
          <InputField ref={confirmation} label="Confirm new password" type="password" autoComplete="new-password"
            required error={confirmationTouched && !validation.matches ? "Passwords don’t match." : undefined}
            onChange={() => { setConfirmationTouched(true); checkFields(); }}
            onBlur={() => setConfirmationTouched(true)} />
          <button type="submit" className={primary + " disabled:cursor-not-allowed disabled:opacity-50"}
            disabled={loading || !validation.valid}>Reset password</button>
        </form>
      )}
      <Link to="/login" replace className="mx-auto mt-2 flex min-h-11 w-fit items-center hover:text-white hover:underline">
        Back to login
      </Link>
      {loading && <AuthLoader label="Resetting password…" />}
    </section>
  );
}
