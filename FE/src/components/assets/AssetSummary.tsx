import { useContext, useState } from "react";
import { money, type Asset } from "../../data/assets";
import type { Period } from "../../data/dashboard";
import PeriodPicker from "../dashboard/PeriodPicker";
import { DashboardProgress } from "../../context/dashboard-progress";
import { CountUp } from "../dashboard/DashboardEntrance";

type Props = { rows: Asset[]; month: string };

function AssetTotal({ value }: { value: number }) {
  const progress = useContext(DashboardProgress);
  const [whole, cents] = money(value * progress).split(".");
  return (
    <p className="asset-total">
      <span className="sr-only">LKR {money(value)}</span>
      <span aria-hidden="true"><small>LKR </small>{whole}<small>.{cents}</small></span>
    </p>
  );
}

function ValueCard({ rows, month, deposits = false }: Props & { deposits?: boolean }) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const [showChange, setShowChange] = useState(!deposits);
  const title = deposits ? "Bank Deposits" : "Portfolio Value";
  const start = new Date(month + "-01T00:00:00Z");
  start.setUTCMonth(start.getUTCMonth() - ({ Monthly: 1, Quarterly: 3, Yearly: 12 }[period] - 1));
  const cutoff = start.toISOString().slice(0, 10);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const previous = rows.reduce((sum, row) => sum + (row.date < cutoff ? row.amount : 0), 0);

  return (
    <article className={"dash-panel asset-stat " + (deposits ? "asset-bank" : "asset-value")}>
      <div className="flex items-center justify-between">
        <AssetIcon category={deposits ? "FD" : "Savings"} />
        <PeriodPicker title={title} value={period} onChange={next => {
          setPeriod(next);
          setShowChange(true);
        }} />
      </div>
      <div className="flex items-center justify-between">
        <h2>{title}</h2>
        <span className={showChange ? "rounded-full bg-field px-3 py-1 text-[.75em]" : "sr-only"} title={period + " change"}>
          {previous ? <>▴&#x3000;<CountUp value={Math.round((total / previous - 1) * 100)} /> %</> : "New"}
        </span>
      </div>
      <AssetTotal value={total} />
    </article>
  );
}

export function AssetIcon({ category }: { category: Asset["category"] }) {
  const paths = {
    Stocks: "M3 3v18h18M7 16v-4m5 4V9m5 7v-6M6 8l6-5 5 3 4-4",
    Gold: "M12 3v18M3 12h18M6 6l12 12M6 18 18 6",
    Savings: "M17 7c0-5-11-5-11 0s12 4 12 10-12 5-12 0M12 1v22",
    FD: "M2 8l10-6 10 6H2Zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20",
    Bonds: "M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h4",
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={category === "Gold" ? 4 : 2} aria-hidden="true"><path d={paths[category]} /></svg>;
}

export default function AssetSummary({ rows, month }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.235fr_1fr_1.235fr] xl:items-start">
      <ValueCard rows={rows} month={month} />
      <article className="dash-panel asset-stat asset-gold">
        <span className="text-sky-200"><AssetIcon category="Gold" /></span>
        <h2>Gold</h2>
        <div className="text-[1.35em] font-light">
          {[...new Set(rows.flatMap(a=>a.gold?[a.gold.purity]:[]))].map(purity=>
            <p key={purity}>{purity} · {money(rows.reduce((sum,a)=>sum+(a.gold?.purity===purity?a.amount:0),0))} LKR</p>)}
          {!rows.some(a=>a.gold)&&<p>0.00 LKR</p>}
        </div>
      </article>
      <ValueCard deposits rows={rows.filter(row => row.category === "Savings" || row.category === "FD")} month={month} />
    </div>
  );
}
