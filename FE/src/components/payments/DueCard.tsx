import { useContext, useState } from "react";
import type { Period } from "../../data/dashboard";
import type { Payment } from "../../data/payments";
import Amount from "../dashboard/Amount";
import { DashboardProgress } from "../../context/dashboard-progress";
import { CountUp } from "../dashboard/DashboardEntrance";
import PeriodPicker from "../dashboard/PeriodPicker";

export default function DueCard({ month, records }: { month: string; records: Payment[] }) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const number = Number(month.slice(5));
  const start = period === "Yearly" ? 1 : period === "Monthly" ? number : number - (number - 1) % 3;
  const first = month.slice(0, 5) + String(start).padStart(2, "0");
  const rows = records.filter(row => row.date >= first && row.date.slice(0, 7) <= month && row.kind !== "Transfer" && (row.status==="Pending"||row.status==="Confirmed"));
  const total = rows.reduce((sum, row) => sum + Math.abs(row.amount)*(row.reversalOf?-1:1), 0);
  const due = rows.reduce((sum, row) => sum + (row.status === "Pending" ? Math.abs(row.amount) : 0), 0);
  const percent = total ? Math.round(due / total * 100) : 0;
  return (
    <article className="dash-panel flow-card due-card">
      <div className="flex items-center justify-between">
        <span className="text-amber-300" aria-hidden="true">◷</span>
        <PeriodPicker title="Total due" value={period} onChange={setPeriod} />
      </div>
      <h2>Total Due</h2>
      <div className="flow-value"><Amount value={due} /></div>
      <DueChart percent={percent} />
    </article>
  );
}

function DueChart({ percent }: { percent: number }) {
  const progress = useContext(DashboardProgress);
  return (
      <div className="relative mx-auto grid size-[11em] place-items-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" fill="none" strokeWidth="12" aria-hidden="true">
          <circle cx="50" cy="50" r="44" stroke="white" pathLength="100" strokeDasharray={100 * progress + " 100"} />
          <circle cx="50" cy="50" r="44" stroke="currentColor" className="text-amber-400" pathLength="100" strokeDasharray={percent * progress + " 100"} />
        </svg>
        <span className="text-2xl"><CountUp value={percent} />%</span>
      </div>
  );
}
