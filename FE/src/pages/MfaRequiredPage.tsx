import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FormEvent,
} from "react";
import AuthLoader from "../components/AuthLoader";
import InputField from "../components/InputField";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  enrollMfa,
  MfaError,
  mfaStatus,
  type Mode,
  type Setup,
} from "../lib/auth";

const primary =
  "mt-5 min-h-11 w-full cursor-pointer rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200";

function SetupKey({ setup }: { setup: Setup }) {
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(setup.secret);
      toast("success", "Setup key copied. Clear your clipboard after use.");
    } catch {
      toast("error", "Select the setup key and copy it manually.");
    }
  }

  return (
    <div data-private="">
      <img
        src={setup.qrCode}
        alt="Scan with your authenticator app"
        referrerPolicy="no-referrer"
        className="mx-auto my-4 w-52 max-w-full rounded-control bg-white p-3"
      />
      <details>
        <summary className="cursor-pointer py-3 text-white">
          Can’t scan? Use a setup key
        </summary>
        <p>Choose a time-based key. Keep it private.</p>
        <code className="mt-2 block select-all break-all text-white">
          {setup.secret}
        </code>
        <button
          type="button"
          className="min-h-11 cursor-pointer underline hover:text-white"
          onClick={copy}
        >
          Copy setup key
        </button>
      </details>
    </div>
  );
}

export default function MfaRequiredPage() {
  const { logout, verify } = useAuth();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>();
  const [setup, setSetup] = useState<Setup>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState("Checking verification…");
  const [attempt, setAttempt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  function report(reason: unknown) {
    const status = reason instanceof MfaError ? reason.status : 0;
    if (status === 401 || status === 403) {
      toast("error", "Sign in again to continue verification.");
      void logout();
    } else if (status === 429) {
      toast("error", "Too many attempts. Wait a minute and try again.");
    } else if (status === 400 || status === 409) {
      toast("error", "Code is expired or invalid. Try a new code.");
      if (status === 409 && (setup || mode !== "verify")) {
        setSetup(undefined);
        setAttempt((value) => value + 1);
      }
    } else {
      toast(
        "error",
        "Verification unavailable. Check your connection and try again.",
      );
    }
  }

  const statusError = useEffectEvent(report);
  useEffect(() => {
    let active = true;
    mfaStatus()
      .then((result) => {
        if (active) setMode(result);
      })
      .catch((reason) => {
        if (active) statusError(reason);
      })
      .finally(() => {
        if (active) setLoading("");
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    function clear() {
      setSetup(undefined);
      if (input.current) input.current.value = "";
      if (setup) setMode("restart");
    }
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, [setup]);

  const entering = mode === "verify" || !!setup;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || loading) return;
    if (!mode) {
      setLoading("Checking verification…");
      setAttempt((value) => value + 1);
      return;
    }
    const code = input.current?.value.replace(/\s/g, "") ?? "";
    if (entering && !/^\d{6}$/.test(code)) {
      setError("Enter the six digits shown in your authenticator app.");
      input.current?.focus();
      return;
    }
    busy.current = true;
    setLoading(entering ? "Verifying code…" : "Preparing setup…");
    try {
      if (entering) await verify(code);
      else setSetup(await enrollMfa());
    } catch (reason) {
      report(reason);
      if (input.current) input.current.value = "";
      requestAnimationFrame(() => input.current?.focus());
    } finally {
      busy.current = false;
      setLoading("");
    }
  }

  return (
    <section
      className="mx-auto max-w-[20.75rem] text-center"
      aria-labelledby="mfa-title"
      aria-busy={!!loading}
      inert={!!loading}
    >
      <h1 id="mfa-title" className="text-base font-semibold text-white">
        {mode && mode !== "verify"
          ? "Set up your authenticator"
          : "Two-step verification"}
      </h1>
      <p className="mt-2" aria-live="polite">
        {!mode
          ? loading || "We couldn’t check your verification settings."
          : mode === "verify"
            ? "Enter the current six-digit code from your authenticator app."
            : setup
              ? "Add an account in your authenticator app and scan this QR code. Then enter the code it generates."
              : mode === "restart"
                ? "Your previous setup is incomplete. Restart to get a new key and discard the old entry in your app."
                : "Install Google Authenticator or Microsoft Authenticator on your phone, then continue to get your QR code."}
      </p>
      {setup && <SetupKey setup={setup} />}
      <form method="post" noValidate onSubmit={submit}>
        {entering && (
          <div className="mt-5 text-left" data-private="">
            <InputField
              ref={input}
              label="Verification code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="text-center tracking-[0.3em] tabular-nums"
              required
              spellCheck={false}
              onChange={() => setError(undefined)}
              error={error}
            />
          </div>
        )}
        <button className={primary} type="submit" disabled={!!loading}>
          {entering
            ? "Verify code"
            : mode === "restart"
              ? "Restart setup"
              : mode
                ? "Set up authenticator"
                : "Try again"}
        </button>
      </form>
      <button
        type="button"
        className="mt-2 min-h-11 cursor-pointer hover:text-white hover:underline"
        onClick={logout}
      >
        Back to login
      </button>
      {loading && <AuthLoader label={loading} />}
    </section>
  );
}
