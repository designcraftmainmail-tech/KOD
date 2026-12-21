import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/useAuth";

export default function AuthGuard({ allow }: { allow: "guest" | "mfa" | "authenticated" }) {
  const { state, logout } = useAuth();
  if (state.status === "checking" || state.status === "signingOut") {
    return (
      <main className="grid min-h-dvh place-items-center bg-black px-6">
        <div role="status" className="flex items-center gap-2.5 text-sm text-neutral-300">
          <span
            aria-hidden="true"
            className="size-4 shrink-0 rounded-full border-2 border-white/20 border-t-white motion-safe:animate-spin"
          />
          {state.status === "checking" ? "Checking your session…" : "Signing out…"}
        </div>
      </main>
    );
  }
  if (state.status === "logoutFailed") {
    return (
      <div className="grid min-h-dvh place-content-center gap-4 bg-black px-6 text-center text-sm text-white">
        <p role="alert">Sign-out could not be confirmed. Please try again.</p>
        <button className="min-h-11 cursor-pointer rounded-control bg-white text-black" onClick={logout}>
          Retry sign out
        </button>
      </div>
    );
  }
  if (allow === "authenticated") {
    if (state.status === "authenticated" && state.mfaRequired === false) return <Outlet />;
    return <Navigate to={state.status === "guest" ? "/login" : "/mfa-required"} replace />;
  }
  if (state.status === allow) return <Outlet />;
  const destination = { guest: "/login", mfa: "/mfa-required", authenticated: "/dashboard" };
  return <Navigate to={destination[state.status]} replace />;
}
