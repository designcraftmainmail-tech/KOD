import { useRef, useState, type FormEvent } from "react";
import AuthLoader from "../components/AuthLoader";
import { Link } from "react-router";
import InputField from "../components/InputField";
import { useAuth } from "../context/useAuth";
import { emailError } from "../lib/validation";

const emailKey = "kod.rememberedEmail";

function savedEmail() {
  try {
    return localStorage.getItem(emailKey) ?? "";
  } catch {
    return "";
  }
}

function rememberEmail(email: string) {
  try {
    if (email) localStorage.setItem(emailKey, email);
    else localStorage.removeItem(emailKey);
  } catch {
    // Private browsing can disable storage. Remembering email is optional.
  }
}

function LoginPage() {
  const { login } = useAuth();
  const [initialEmail] = useState(savedEmail);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const remember = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const email = emailInput.current?.value.trim() ?? "";
    const password = passwordInput.current?.value ?? "";
    const issues = {
      email: emailError(email),
      password: password ? undefined : "Enter your password.",
    };
    setErrors(issues);
    if (issues.email || issues.password) {
      (issues.email ? emailInput : passwordInput).current?.focus();
      return;
    }

    const save = remember.current?.checked;
    pending.current = true;
    setSubmitting(true);
    try {
      const success = await login(email, password);
      if (success) rememberEmail(save ? email : "");
      else if (passwordInput.current) passwordInput.current.value = "";
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-[20.75rem]"
      method="post"
      noValidate
      aria-busy={submitting}
      inert={submitting}
      onSubmit={submit}
    >
      <h1 className="sr-only">Log in to KOD</h1>
      <div className="space-y-5">
        <InputField
          ref={emailInput}
          id="email"
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="admin@gmail.com"
          defaultValue={initialEmail}
          disabled={submitting}
          error={errors.email}
          onBlur={event => setErrors({ ...errors, email: emailError(event.currentTarget.value) })}
          onChange={() => setErrors({ ...errors, email: undefined })}
          required
        />
        <InputField
          ref={passwordInput}
          label="Password"
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          disabled={submitting}
          error={errors.password}
          onBlur={event => {
            if (!event.currentTarget.value) setErrors({ ...errors, password: "Enter your password." });
          }}
          onChange={() => setErrors({ ...errors, password: undefined })}
          required
        />
      </div>
      <Link
        to="/forgot-password"
        className="mt-2 ml-auto flex min-h-11 w-fit items-center hover:text-white hover:underline"
      >
        Forgot password?
      </Link>
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-5">
        <input
          ref={remember}
          type="checkbox"
          name="remember"
          defaultChecked={!!initialEmail}
          disabled={submitting}
          onChange={event => {
            if (!event.currentTarget.checked) rememberEmail("");
          }}
          className="size-4 accent-white"
        />
        Remember my email
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="mt-2 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200 disabled:cursor-wait disabled:opacity-75"
      >
        Log in
      </button>
      {submitting && <AuthLoader label="Logging in…" />}
    </form>
  );
}

export default LoginPage;
