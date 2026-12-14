import { useState } from "react";
import { metrics, type Period } from "../../data/dashboard";
import PeriodPicker from "./PeriodPicker";
import Amount from "./Amount";

export default function ProfitCard() {
  const [period, setPeriod] = useState<Period>("Monthly");
  return (
    <article className="profit flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <span>{period === "Monthly" ? "Jan" : period === "Quarterly" ? "Q1" : "2026"}</span>
          <PeriodPicker title="Total profit" value={period} onChange={setPeriod} />
        </div>
        <h2 className="mt-1 text-[1.45em] font-bold">Total Profit</h2>
      </div>
      <div className="text-[2.5em]"><Amount value={metrics[period].profit} /></div>
    </article>
  );
}
