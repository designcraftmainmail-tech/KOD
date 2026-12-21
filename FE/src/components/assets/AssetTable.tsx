import { useState } from "react";
import { money, type Asset, type Category } from "../../data/assets";
import { downloadCsv } from "../../lib/export-loans";
import InputField from "../InputField";
import Dropdown from "../Dropdown";
import TableFilter from "../TableFilter";
import { AssetIcon } from "./AssetSummary";

type Props = { rows: Asset[]; month: string; onView: (row: Asset) => void };
const filters = ["All", "Stocks", "Gold", "Savings", "FD"] as const;
const labels: Record<Category, string> = { Stocks: "Stocks", Gold: "Gold", Bonds: "Bonds", Savings: "Savings Deposit", FD: "Fixed Deposit" };
const pageSize = 5;
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

export default function AssetTable({ rows, month, onView }: Props) {
  const [filter, setFilter] = useState<typeof filters[number]>("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const matches = rows.filter(row => (filter === "All" || filter === row.category) &&
    [row.code,row.ticker, row.name, labels[row.category], row.position, row.detail].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const start = (page - 1) * pageSize;

  function exportRows(format: string) {
    if (format === "pdf") window.print();
    if (format === "csv") downloadCsv([
      ["Code","Asset","Unit price", "Category", "Position", "Details", "Amount (LKR)", "Date"],
      ...matches.map(row => [row.code,row.name,row.unitPrice??"", row.category, row.position, row.detail, row.amount, row.date]),
    ], "assets-" + month + ".csv");
  }

  return (
    <section className="asset-register min-w-0 rounded-3xl p-4 sm:p-6" aria-label="Assets">
      <h2 className="hidden print:block">Assets · {month}</h2>
      <div className="asset-toolbar mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap gap-1.5 max-[36rem]:w-full">
          <TableFilter label="Asset category" value={filter}
            options={filters.map(value => ({ value, label: value === "All" ? "All (" + rows.length + ")" : value }))}
            onChange={value => { setFilter(value); setPage(1); }} />
        </div>
        <div className="asset-actions flex flex-auto flex-wrap items-center justify-end gap-3">
          <div className="asset-search relative w-full sm:w-55">
            <svg className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/><path d="M15 15l7 7"/>
            </svg>
            <InputField hideLabel label="Search assets" placeholder="Search by asset or position" type="search"
              value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
          </div>
          <Dropdown label="Export assets" value="export" options={[
            { value: "export", label: "Export CSV/PDF" }, { value: "csv", label: "Download CSV" }, { value: "pdf", label: "Print / Save PDF" },
          ]} onChange={exportRows} />
        </div>
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[52rem] text-left wrap-anywhere [&_td]:px-2 [&_th]:px-2">
        <thead><tr>{["Asset & Code","Category","Position","Unit Price","Current Value","Valuation Date","Actions"].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {matches.map((row, index) => (
            <tr key={row.id} className={index < start || index >= start + pageSize ? "hidden print:table-row" : ""}>
              <td><div className="flex items-center gap-3">
                <span className="asset-symbol hidden size-9 shrink-0 place-items-center rounded-full bg-field sm:grid print:hidden">
                  {row.category === "Gold" ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m2 6 10-5 10 5-10 5zm0 2 9 5v10l-9-5zm20 0-9 5v10l9-5z"/></svg>
                  ) : row.category === "FD" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 19H4V3h15v9M7 7h9M7 11h6m0 7v5l3-2 3 2v-5"/><circle cx="16" cy="15" r="4"/></svg>
                  ) : <AssetIcon category={row.category === "Savings" ? "FD" : row.category} />}
                </span>
                <div><strong>{row.name}</strong><small>{row.code}</small></div>
              </div></td>
              <td>{labels[row.category]}</td>
              <td><strong>{row.category==="Bonds"?row.quantity+" · ":""}{row.position}</strong><small>{row.detail}</small></td>
              <td>{row.unitPrice===undefined?"—":money(row.unitPrice)}</td>
              <td><strong>{money(row.amount)}</strong> LKR</td>
              <td>{dateFormat.format(new Date(row.date))}</td>
              <td className="text-right print:hidden"><button aria-label={"View " + row.name} className="size-10 cursor-pointer rounded-full text-2xl hover:bg-white/10" onClick={() => onView(row)}>›</button></td>
            </tr>
          ))}
          {matches.length === 0 && <tr><td colSpan={7} className="text-center">No matching assets</td></tr>}
          {Array.from({ length: Math.max(0, pageSize - Math.max(1, matches.length - start)) }, (_, i) =>
            <tr key={"space-" + i} aria-hidden="true" className="print:hidden"><td colSpan={7} /></tr>)}
        </tbody>
      </table></div>
      <div className="mt-4 flex flex-wrap justify-end gap-2 print:hidden">
        <button className="dash-chip disabled:opacity-60" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        {Array.from({ length: pages }, (_, i) => <button key={i} className="dash-chip" aria-pressed={page === i+1} onClick={() => setPage(i+1)}>{i+1}</button>)}
        <button className="dash-chip disabled:opacity-60" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  );
}
