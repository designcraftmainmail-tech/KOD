import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import AuthLoader from "../components/AuthLoader";
import InputField from "../components/InputField";
import { useToast } from "../context/useToast";
import { requestRecovery } from "../lib/auth";
import { emailError } from "../lib/validation";

const cooldownKey = "kod.recoveryCooldown";

function remaining() {
  try {
    const seconds = Math.ceil((Number(sessionStorage.getItem(cooldownKey)) - Date.now()) / 1000);
    return seconds > 0 && seconds <= 60 ? seconds : 0;
  } catch {
    return 0;
  }
}

export default function ForgotPasswordPage() {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [until, setUntil] = useState(() => Date.now() + remaining() * 1000);
  const [seconds, setSeconds] = useState(remaining);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (!left) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [until]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || seconds) return;
    const email = input.current?.value.trim() ?? "";
    const issue = emailError(email);
    setError(issue);
    if (issue) {
      input.current?.focus();
      return;
    }
    pending.current = true;
    setLoading(true);
    try {
      const status = await requestRecovery(email);
      if (status === 202 || status === 429) {
        const deadline = Date.now() + 60000;
        setUntil(deadline);
        setSeconds(60);
        try {
          sessionStorage.setItem(cooldownKey, String(deadline));
        } catch {
          // The in-memory timer still works if browser storage is blocked.
        }
        if (status === 202) setSent(true);
        else toast("error", "Too many requests. Wait a minute and try again.");
      } else if (status === 400) {
        setError("Enter a valid email address.");
      } else {
        toast("error", "Unable to request a reset link. Please try again.");
      }
    } catch {
      toast("error", "Check your connection and try again.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return (
    <form className="mx-auto max-w-[20.75rem]" method="post" noValidate
      onSubmit={submit} aria-busy={loading} inert={loading}>
      <h1 className="text-center text-base font-semibold text-white">Forgot Password</h1>
      <p className="mt-1 text-center" role="status">
        {sent ? "If your account is eligible, we’ll send you a password reset link."
          : "Enter your email address to receive a password reset link."}
      </p>
      <div className="mt-5">
        <InputField ref={input} label="Email" type="email" autoComplete="email" required
          autoCapitalize="none" spellCheck={false} error={error} placeholder="admin@gmail.com"
          onBlur={event => setError(emailError(event.currentTarget.value))}
          onChange={() => { setError(undefined); setSent(false); }} />
      </div>
      <p className="mt-3">Open the latest link in this same browser within 15 minutes.</p>
      <button type="submit" disabled={loading || seconds > 0}
        className="mt-5 min-h-11 w-full cursor-pointer rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200 disabled:cursor-default disabled:opacity-70">
        {seconds ? "Resend in " + seconds + "s" : sent ? "Resend link" : "Send reset link"}
      </button>
      <Link to="/login" className="mx-auto mt-2 flex min-h-11 w-fit items-center hover:text-white hover:underline">
        Back to login
      </Link>
      {loading && <AuthLoader label="Requesting reset link…" />}
    </form>
  );
}
