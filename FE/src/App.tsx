import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import AuthGuard from "./components/AuthGuard";
import ChangePasswordForm from "./components/ChangePasswordForm";
import AuthProvider from "./context/AuthProvider";
import ToastProvider from "./context/ToastProvider";
import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import AssetsPage from "./pages/AssetsPage";
import AccountsPage from "./pages/AccountsPage";
import BorrowersPage from "./pages/BorrowersPage";
import Dashboard from "./pages/Dashboard";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import LoansPage from "./pages/LoansPage";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import MfaRequiredPage from "./pages/MfaRequiredPage";
import PaymentsPage from "./pages/PaymentsPage";
import ProfilePage from "./pages/ProfilePage";
import ReportsPage from "./pages/ReportsPage";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route element={<AuthGuard allow="guest" />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
              </Route>
            </Route>
            <Route element={<AuthLayout />}>
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
            <Route element={<AuthGuard allow="mfa" />}>
              <Route element={<AuthLayout />}>
                <Route path="/mfa-required" element={<MfaRequiredPage />} />
              </Route>
            </Route>
            <Route element={<AuthGuard allow="authenticated" />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<ProfilePage />}>
                  <Route path="change-password" element={<ChangePasswordForm />} />
                </Route>
                <Route path="/payments" element={<PaymentsPage />} />
                <Route path="/accounts" element={<AccountsPage />} />
                <Route path="/loans" element={<LoansPage />} />
                <Route path="/borrowers" element={<BorrowersPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/assets" element={<AssetsPage />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
