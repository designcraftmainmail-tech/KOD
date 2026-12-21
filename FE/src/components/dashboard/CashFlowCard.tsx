import { useState } from "react";
import { type Period } from "../../data/dashboard";
import { CountUp } from "./DashboardEntrance";
import Amount from "./Amount";
import PeriodPicker from "./PeriodPicker";

type Props = {
  heading?: string;
  kind: "paid" | "expense";
  getSeries: (period: Period) => {label:string; paid:number; expense:number}[];
};

export default function CashFlowCard({ kind, getSeries, heading }: Props) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const paid = kind === "paid";
  const title = heading ?? (paid ? "Receipts" : "Payouts");
  const series = getSeries(period);
  const [active, setActive] = useState<string | null>(null);
  const total = series.at(-1)?.[kind] ?? 0;
  const previous = series.at(-2)?.[kind];
  const change = previous ? Math.round((total - previous) / previous * 100) : null;
  const peak = Math.max(1, ...series.map(item => item[kind]));
  const current = series.find(item => item.label === active);
  return (
    <article className={"dash-panel flow-card " + kind}>
      <div className="flex items-center justify-between">
        <span aria-hidden="true" className={paid ? "text-green-500" : "text-red-500"}>$</span>
        <PeriodPicker title={title} value={period} onChange={value => {
          setActive(null);
          setPeriod(value);
        }} />
      </div>
      <div className="flex items-center justify-between">
        <h2>{title}</h2>
        {change !== null && <span className="rounded-full bg-field px-3 py-1 text-[.85em]">{change < 0 ? "↘" : "↗"} <CountUp value={Math.abs(change)} />%</span>}
      </div>
      <div className="flow-value"><Amount value={total} /></div>
      <div className="relative">
        <div aria-hidden="true" className="bar-tooltip">
          {current && (
            <span>{current.label} · LKR {current[kind].toLocaleString("en-US")}</span>
          )}
        </div>
        <ul className="bars" aria-label={title + " by period"}>
          {series.map(item => (
            <li key={item.label}>
              <button
                type="button"
                aria-label={`${item.label}, LKR ${item[kind].toLocaleString("en-US")}`}
                data-active={active === item.label}
                onPointerEnter={event => {
                  if (event.pointerType === "mouse") setActive(item.label);
                }}
                onPointerLeave={event => {
                  if (event.pointerType === "mouse") setActive(null);
                }}
                onFocus={() => setActive(item.label)}
                onBlur={() => setActive(null)}
                onClick={event => {
                  event.currentTarget.focus({ preventScroll: true });
                  setActive(item.label);
                }}
                onKeyDown={event => {
                  if (event.key === "Escape") setActive(null);
                }}
              >
                <span className="bar-fill" style={{ height: item[kind] / peak * 100 + "%" }} />
                <span className="bar-label">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
