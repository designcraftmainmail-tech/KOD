import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { restoreSession, signIn, signOut, verifyMfa, MfaError } from "../lib/auth";
import { AuthContext, type AuthState } from "./useAuth";
import { useToast } from "./useToast";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "checking" });
  const revision = useRef<symbol | null>(null);
  const busy = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const toast = useToast();
  const showError = useEffectEvent((message: string) => toast("error", message));

  useEffect(() => {
    if (state.status === "guest" && state.message) showError(state.message);
  }, [state]);

  const restore = useCallback(async () => {
    if (busy.current) return;
    const version = Symbol();
    revision.current = version;
    const next = await restoreSession();
    if (version !== revision.current) return;
    setState(previous => {
      if (next.status === "guest" && !next.message &&
          (previous.status === "authenticated" || previous.status === "mfa")) {
        return { status: "guest", message: "Your session ended. Please log in again." };
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const events = typeof BroadcastChannel === "function" ? new BroadcastChannel("kod-auth") : null;
    channel.current = events;
    if (events) events.onmessage = () => {
      if (!busy.current) setState(previous => previous.status === "mfa" ? { status: "checking" } : previous);
      void restore();
    };
    void restore();
    return () => {
      revision.current = null;
      events?.close();
      channel.current = null;
    };
  }, [restore]);

  useEffect(() => {
    if (state.status !== "authenticated" && state.status !== "mfa") return;
    const check = () => {
      if (document.visibilityState === "visible") void restore();
    };
    const timer = window.setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [state.status, restore]);

  async function login(email: string, password: string) {
    if (busy.current) return false;
    busy.current = true;
    const version = Symbol();
    revision.current = version;
    try {
      const next = await signIn(email, password);
      if (revision.current !== version) return false;
      setState(next);
      if (next.status === "guest") return false;
      channel.current?.postMessage("changed");
      return true;
    } finally {
      busy.current = false;
    }
  }

  async function logout() {
    if (busy.current) return;
    busy.current = true;
    const version = Symbol();
    revision.current = version;
    setState({ status: "signingOut" });
    try {
      const success = await signOut();
      if (revision.current !== version) return;
      setState(success ? { status: "guest" } : { status: "logoutFailed" });
      channel.current?.postMessage("changed");
    } finally {
      busy.current = false;
    }
  }

  async function verify(code: string) {
    if (busy.current || (state.status !== "mfa" && state.status !== "authenticated")) throw new MfaError(409);
    busy.current = true;
    const version = Symbol();
    revision.current = version;
    try {
      const next = await verifyMfa(code);
      if (revision.current !== version || next.status === "mfa") throw new MfaError(401);
      if (state.status === "authenticated" &&
          (next.status !== "authenticated" || next.profile.id !== state.profile.id)) throw new MfaError(401);
      setState(next);
      channel.current?.postMessage("changed");
    } finally {
      busy.current = false;
    }
  }

  function passwordReset() {
    revision.current = null;
    setState({ status: "guest" });
    channel.current?.postMessage("changed");
  }

  return <AuthContext.Provider value={{ state, login, logout, verify, passwordReset }}>{children}</AuthContext.Provider>;
}
