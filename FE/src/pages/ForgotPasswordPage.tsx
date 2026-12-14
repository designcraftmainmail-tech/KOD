import UsernameField from "../components/UsernameField";
import { Link } from "react-router";
import { useToast } from "../context/useToast";

export default function ForgotPasswordPage() {
  const showToast = useToast();

  return (
    <form
      className="mx-auto max-w-[20.75rem]"
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        showToast("error", "Password reset is unavailable. No email was sent.");
      }}
    >
      <h1 className="text-center text-base font-semibold text-white">
        Forgot Password
      </h1>
      <p className="mt-1 text-center">
        Enter your email address to receive a password reset link.
      </p>
      <div className="mt-5">
        <UsernameField />
      </div>
      <button
        type="submit"
        className="mt-5 min-h-11 w-full cursor-pointer rounded-control bg-white text-sm font-semibold text-black hover:bg-neutral-200"
      >
        Password Reset
      </button>
      <Link
        to="/login"
        className="mx-auto mt-2 flex min-h-11 w-fit items-center hover:text-white hover:underline"
      >
        Back to login
      </Link>
    </form>
  );
}
