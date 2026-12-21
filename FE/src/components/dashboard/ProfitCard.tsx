import { movement, type Entry } from "../../data/journal";
import { asOf } from "../../data/register";
import { useState } from "react";
import { periodStart, type Period } from "../../data/dashboard";
import PeriodPicker from "./PeriodPicker";
import Amount from "./Amount";

export default function ProfitCard({posted}:{posted:Entry[]}) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const start = periodStart(asOf,period);
  const label = period === "Monthly"
    ? new Date(asOf).toLocaleString("en-US", { month: "short", timeZone: "UTC" })
    : period === "Quarterly" ? "Q" + Math.ceil(Number(asOf.slice(5, 7)) / 3) : asOf.slice(0, 4);
  const net = movement(posted.filter(p=>p.date>=start));
  return (
    <article data-loss={net < 0} className="profit flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between">
          <span>{label}</span>
          <PeriodPicker title="Total profit" value={period} onChange={setPeriod} />
        </div>
        <h2 className="mt-1 text-[1.45em] font-bold">Total Profit</h2>
      </div>
      <div className="text-[2.5em]"><Amount value={net/100} /></div>
    </article>
  );
}
