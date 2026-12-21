import { useState } from "react";

import PanelHeading from "./PanelHeading";
import NavIcon from "../NavIcon";
import Dropdown from "../Dropdown";

const sortOptions = [
  { value: "", label: "Filter" },
  { value: "high", label: "Highest" },
  { value: "low", label: "Lowest" },
];

export default function TransactionHistory({transactions}:{transactions:{id:string;title:string;detail:string;amount:number}[]}) {
  const [tab, setTab] = useState("All");
  const [sort, setSort] = useState("");
  const rows = transactions.filter(({ amount }) =>
    tab === "All" || (tab === "Income" ? amount > 0 : amount < 0)
  );
  if (sort) rows.sort((a, b) => (Math.abs(a.amount) - Math.abs(b.amount)) * (sort === "low" ? 1 : -1));

  return (
    <article className="dash-panel history">
      <PanelHeading title="Transaction History" to="/payments" />
      <div className="my-[1.2em] flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-full bg-field">
          {["All", "Income", "Spending"].map(item => (
            <button key={item} type="button" className="dash-chip" aria-pressed={tab === item} onClick={() => setTab(item)}>
              {item}
            </button>
          ))}
        </div>
        <Dropdown
          label="Sort by transaction amount"
          value={sort}
          options={sortOptions}
          onChange={setSort}
        />
      </div>
      <ul key={tab + sort} tabIndex={0} aria-label={tab + " transactions"} className="divide-y divide-white/15">
        {!rows.length && <li className="py-6 text-center text-muted">No transactions</li>}
        {rows.map(row => (
          <li key={row.id} className="flex items-center gap-[1.4em] py-[.8em] text-[.93em]">
            <span className="grid size-[3.6em] shrink-0 place-items-center rounded-full bg-field [&>svg]:size-[1.3em]">
              <NavIcon name="payments" />
            </span>
            <div className="flex-1">
              <p className="font-medium">{row.title}</p>
              <p className="mt-1 text-muted">{row.detail}</p>
            </div>
            <span className="shrink-0 text-right tabular-nums">{row.amount > 0 && "+"}{row.amount.toFixed(2)} <small>LKR</small></span>
          </li>
        ))}
      </ul>
    </article>
  );
}
