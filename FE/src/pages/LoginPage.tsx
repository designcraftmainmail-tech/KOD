import InputField from "../components/InputField";
import UsernameField from "../components/UsernameField";
import { Link, useNavigate } from "react-router";

function LoginPage() {
  const navigate = useNavigate();

  return (
    <form
      className="mx-auto max-w-[20.75rem]"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        navigate("/dashboard", { replace: true });
      }}
    >
      <h1 className="sr-only">Log in to KOD</h1>
      <div className="space-y-5">
        <UsernameField />
        <InputField
          label="Password"
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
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
          type="checkbox"
          name="remember"
          className="size-4 accent-white"
        />
        Remember me
      </label>
      <button
        type="submit"
        className="mt-2 min-h-11 w-full cursor-pointer rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200"
      >
        Log in
      </button>
    </form>
  );
}

export default LoginPage;
