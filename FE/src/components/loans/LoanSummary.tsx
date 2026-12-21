import { useState } from "react";
import type { Loan } from "../../data/loans";
import type { Period } from "../../data/dashboard";
import FundingCard from "../dashboard/FundingCard";
import PeriodPicker from "../dashboard/PeriodPicker";
import Amount from "../dashboard/Amount";
import { CountUp } from "../dashboard/DashboardEntrance";

type Props = { loans: Loan[]; sponsors: Loan[]; date: Date };

const metrics = [
  { label: "Total Outstanding", style: "outstanding", value: (loan: Loan) => loan.principal - loan.paid },
  { label: "Principal Repaid", style: "repaid", value: (loan: Loan) => loan.paid },
  { label: "Overdue Instalments", style: "overdue", value: (loan: Loan) => loan.status === "Overdue" ? loan.payment : 0 },
];

function periodStart(date: Date, period: Period) {
  const month = date.getMonth();
  return new Date(date.getFullYear(), period === "Yearly" ? 0 : period === "Quarterly" ? month - month % 3 : month, 1);
}

function BalanceCard({ metric, loans, date }: Pick<Props, "loans" | "date"> & { metric: typeof metrics[number] }) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const start = periodStart(date, period);
  const sum = loans.filter(loan => loan.dueDate >= start && loan.dueDate <= date)
    .reduce((total, loan) => total + metric.value(loan), 0);
  const caption = period === "Monthly" ? date.toLocaleString("en-US", { month: "short" })
    : period === "Quarterly" ? "Q" + (Math.floor(date.getMonth() / 3) + 1) : date.getFullYear();
  return (
    <article className={`loan-balance ${metric.style}`}>
      <div className="flex items-center justify-between">
        <span>{caption}</span>
        <PeriodPicker title={metric.label} value={period} onChange={setPeriod} />
      </div>
      <h2 className="mt-2 text-lg font-bold">{metric.label}</h2>
      <div className="mt-6 text-[1.85em]"><Amount value={sum} /></div>
    </article>
  );
}

export default function LoanSummary({ loans, sponsors, date }: Props) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const active = loans.filter(loan => loan.status !== "Completed").length;
  const issued = loans.filter(loan => loan.issueDate >= periodStart(date, period) && loan.issueDate <= date);
  return (
    <div className="loan-summary">
      <div className="loan-stats">
        <article className="dash-panel small-stat">
          <span aria-hidden="true" className="text-xl text-sky-200">✱</span>
          <h2>Active Loans</h2>
          <p><span className="text-xl"><CountUp value={active} /></span> / <CountUp value={loans.length} /></p>
        </article>
        <FundingCard data={{ sponsors: sponsors.length, total: sponsors.reduce((sum, row) => sum + row.principal - row.paid, 0) }} />
        <article className="dash-panel small-stat">
          <span aria-hidden="true" className="text-xl text-green-500">$</span>
          <h2>Total Loan Amount</h2>
          <div className="text-[1.85em]"><Amount value={loans.reduce((sum, loan) => sum + loan.principal, 0)} /></div>
        </article>
        <article className="dash-panel small-stat">
          <div className="flex flex-wrap items-center justify-between">
            <span aria-hidden="true" className="text-xl text-sky-200">✱</span>
            <PeriodPicker title="New loans" value={period} onChange={setPeriod} />
          </div>
          <h2>New Loans</h2>
          <p className="text-xl"><CountUp value={issued.length} /></p>
        </article>
      </div>
      <div className="loan-balances">
        {metrics.map(metric => <BalanceCard key={metric.label} metric={metric} loans={loans} date={date} />)}
      </div>
    </div>
  );
}
