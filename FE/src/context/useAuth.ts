import { createContext, useContext } from "react";
import type { Session } from "../lib/auth";

export type AuthState = Session | { status: "checking" | "signingOut" | "logoutFailed" };

type Auth = {
  state: AuthState;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  verify: (code: string) => Promise<void>;
  passwordReset: () => void;
};

export const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth requires an AuthProvider");
  return value;
}
