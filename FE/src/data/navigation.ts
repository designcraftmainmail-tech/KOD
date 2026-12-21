import type { NavIconName } from "../components/NavIcon";

export const navigation = [
  { label: "Dashboard", icon: "dashboard", to: "/dashboard" },
  { label: "Payments", icon: "payments", to: "/payments" },
  { label: "Accounts", icon: "accounts", to: "/accounts" },
  { label: "Loans", icon: "loans", to: "/loans" },
  { label: "Borrowers", icon: "borrowers", to: "/borrowers" },
  { label: "Reports", icon: "reports", to: "/reports" },
  { label: "Assets", icon: "assets", to: "/assets" },
] satisfies { label: string; icon: NavIconName; to: string }[];
