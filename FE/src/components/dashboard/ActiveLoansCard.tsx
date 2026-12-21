import { useRegister } from "../../context/register";
import { asOf } from "../../data/register";
import { useState } from "react";
import { snapshot, periodStart, type Period } from "../../data/dashboard";
import { CountUp } from "./DashboardEntrance";
import PeriodPicker from "./PeriodPicker";

export default function ActiveLoansCard({loans}:{loans:ReturnType<typeof snapshot>["loans"]}) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const books=useRegister();
  const start=periodStart(asOf,period);
  const before=new Date(Date.parse(start)-86400000).toISOString().slice(0,10);
  const prior=snapshot(books,before).loans;
  const active=loans.filter(l=>l.active || prior.some(p=>p.agreement.key===l.agreement.key&&p.active) ||
    (l.agreement.openingOn || l.agreement.start)>=start);
  return (
    <article className="dash-panel small-stat">
      <div className="flex items-center justify-between">
        <span aria-hidden="true" className="text-[1.8em] text-sky-200">✱</span>
        <PeriodPicker title="Active loans" value={period} onChange={setPeriod} />
      </div>
      <h2>Active Loans</h2>
      <p><span className="text-[1.4em]"><CountUp value={active.length} /></span> &nbsp;/ &nbsp;<CountUp value={loans.length} /></p>
    </article>
  );
}
