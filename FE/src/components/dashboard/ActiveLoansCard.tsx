import { useState } from "react";
import { loanCount, metrics, type Period } from "../../data/dashboard";
import { CountUp } from "./DashboardEntrance";
import PeriodPicker from "./PeriodPicker";

export default function ActiveLoansCard() {
  const [period, setPeriod] = useState<Period>("Monthly");
  return (
    <article className="dash-panel small-stat">
      <div className="flex items-center justify-between">
        <span aria-hidden="true" className="text-[1.8em] text-sky-200">✱</span>
        <PeriodPicker title="Active loans" value={period} onChange={setPeriod} />
      </div>
      <h2>Active Loans</h2>
      <p><span className="text-[1.4em]"><CountUp value={metrics[period].active} /></span> &nbsp;/ &nbsp;<CountUp value={loanCount} /></p>
    </article>
  );
}
