import { useState } from "react";
import DashboardSection from "../sections/dashboard/DashboardSection";
import LoanTableSection from "../sections/dashboard/LoanTableSection";
import { DashboardEntrance } from "../components/dashboard/DashboardEntrance";
import PaymentDrawer from "../components/payments/PaymentDrawer";
import { useRegister } from "../context/register";
import { snapshot } from "../data/dashboard";
import { useToast } from "../context/useToast";
import "../sections/dashboard/dashboard.css";
import "../sections/payments/payments.css";

export default function Dashboard() {
  const books = useRegister();
  const report = snapshot(books);
  const [pay, setPay] = useState<number>();
  const toast = useToast();
  const records = books.people.flatMap(p => p.loans).map(loan => {
    const posted = report.agreements.find(row => row.agreement.key === loan.agreement?.key);
    if (!posted) return loan;
    return {
      ...loan, principal: posted.received / 100, paid: posted.repayments / 100,
      percent: posted.received ? Math.floor(posted.repayments * 10000 / posted.received) / 100 : 0,
    };
  });
  return (
    <DashboardEntrance>
      <DashboardSection report={report} />
      <LoanTableSection records={records.filter(l => l.agreement?.kind === "Loan")} />
      <LoanTableSection profile="Sponsor" records={records.filter(l => l.agreement?.kind === "Sponsor")} onRecord={setPay} />
      {pay && <PaymentDrawer agreement={pay} onClose={() => setPay(undefined)} onSave={row => {
        books.setJournal(previous => [row, ...previous]);
        setPay(undefined);
        toast("success", "Saved " + row.receiptNo);
      }} />}
    </DashboardEntrance>
  );
}
