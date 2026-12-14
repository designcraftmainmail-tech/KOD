import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import ToastProvider from "./context/ToastProvider";
import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import AssetsPage from "./pages/AssetsPage";
import BorrowersPage from "./pages/BorrowersPage";
import Dashboard from "./pages/Dashboard";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import LoansPage from "./pages/LoansPage";
import LoginPage from "./pages/LoginPage";
import PaymentsPage from "./pages/PaymentsPage";
import ReportsPage from "./pages/ReportsPage";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/loans" element={<LoansPage />} />
            <Route path="/borrowers" element={<BorrowersPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/assets" element={<AssetsPage />} />
          </Route>
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
