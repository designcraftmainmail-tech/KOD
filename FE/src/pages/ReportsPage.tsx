import { useRef, useState } from "react";
import TableFilter from "../components/TableFilter";
import InputField from "../components/InputField";
import { useRegister } from "../context/register";
import { cashFlow, periodStart, snapshot, type Books } from "../data/dashboard";
import { asOf, cash, choices } from "../data/register";
import { money } from "../data/assets";
import { downloadCsv } from "../lib/export-loans";
import "../sections/dashboard/dashboard.css";
import "../sections/dashboard/loan-table.css";
import "./reports.css";

const reports = ["Cash Flow", "Loan Aging", "Asset Allocation", "Sponsor Funding"] as const;
type Report = typeof reports[number];
type Table = { headings: string[]; rows: string[][]; footer: string[]; note: string };

function reportTable(type: Report, books: Books, from: string, end: string): Table {
  if (type === "Cash Flow") {
    const { accounts, total } = cashFlow(books, from, end);
    const amounts = (row: typeof total) =>
      [row.opening, row.receipts, row.payouts, row.transfers, row.net, row.closing].map(cash);
    return {
      headings: ["Account", "Opening Balance", "Receipts", "Payouts", "Transfers", "Net Cash Flow", "Closing Balance"],
      rows: accounts.map(row => [row.name, ...amounts(row)]),
      footer: ["Total", ...amounts(total)],
      note: "Opening includes balances introduced at account setup. Transfers show net amounts by account and are excluded from external cash flow.",
    };
  }
  const { aging, allocation, portfolio, sponsors, overdue } = snapshot(books, end);
  if (type === "Loan Aging") {
    const row = (item: typeof aging[number]) =>
      [item.label, String(item.count), cash(item.principal), cash(item.charges), cash(item.due)];
    const total = aging.reduce((sum, a) => ({
      label: "All open loans", count: sum.count + a.count, principal: sum.principal + a.principal,
      charges: sum.charges + a.charges, due: sum.due + a.due,
    }));
    return {
      headings: ["Aging Period", "Open Installments", "Outstanding Principal", "Interest & Fees", "Total Due"],
      rows: total.count ? aging.map(row) : [], footer: row(total),
      note: "Overdue loans · LKR " + cash(overdue) + ". Installments due on the selected date are current.",
    };
  }
  if (type === "Asset Allocation") {
    return {
      headings: ["Asset Category", "Current Value", "Portfolio Percentage"],
      rows: !books.assets.some(a => a.date <= end) ? [] : Object.entries(allocation).map(([name, value]) =>
        [name, money(value), portfolio ? (value * 100 / portfolio).toFixed(2) + "%" : "—"]),
      footer: ["Portfolio", money(portfolio), portfolio ? "100.00%" : "0.00%"],
      note: "Includes available valuations dated on or before the selected date. Previous quotes are unavailable.",
    };
  }
  const sum = (field: "received" | "repayments" | "balance") =>
    cash(sponsors.reduce((value, sponsor) => value + sponsor[field], 0));
  return {
    headings: ["Sponsor", "Principal Received", "Repayments", "Outstanding Balance"],
    rows: sponsors.map(s => [s.name, cash(s.received), cash(s.repayments), cash(s.balance)]),
    footer: ["Total", sum("received"), sum("repayments"), sum("balance")],
    note: "Principal received includes opening principal. Repayments exclude interest and fees.",
  };
}

export default function ReportsPage() {
  const books = useRegister();
  const [type, select] = useState<Report>("Cash Flow");
  const [from, setFrom] = useState(periodStart(asOf, "Monthly"));
  const [end, setEnd] = useState(asOf);
  const flow = type === "Cash Flow";
  const valid = end && end <= asOf && (!flow || (from && from <= end));
  const table = valid ? reportTable(type, books, from, end) : null;
  const dates = flow ? from + " – " + end : "As of " + end;
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(1);
  const pageSize = 4;
  const pages = Math.ceil((table?.rows.length ?? 0) / pageSize);
  const current = Math.max(1, Math.min(page, pages));
  const dateStyle = "h-10 rounded-full border-white bg-transparent text-xs sm:text-xs";

  return <section className="financial-report loan-section min-w-0" aria-label="Financial reports">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-bold">{type}</h2>
      <span className="text-muted">{dates} · LKR</span>
    </div>
    <div className="loan-toolbar">
      <div className="loan-status mr-auto flex flex-wrap gap-2">
        <TableFilter label="Report" value={type} options={choices(reports)} buttonClassName=""
          onChange={value => { select(value); setPage(1); }} />
      </div>
      <div className="flex flex-wrap items-end gap-3 max-sm:w-full">
        {flow && <InputField className={dateStyle} type="date" label="From" value={from} max={end || asOf}
          onChange={e => { setFrom(e.target.value); setPage(1); }} />}
        <InputField className={dateStyle} type="date" label={flow ? "Through" : "As of"} value={end} max={asOf}
          onChange={e => { setEnd(e.target.value); setPage(1); }} />
        <button type="button" disabled={!table} onClick={() => dialog.current?.showModal()}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 2v11m-4-4 4 4 4-4M3 12v5h14v-5" />
          </svg>
          Export CSV/PDF
        </button>
      </div>
    </div>
    {!table ? <p className="mt-5" role="alert">Select valid dates through {asOf}. The start must be on or before the end.</p> : <>
      <div className="loan-scroll" role="region" aria-label={type + " records"} tabIndex={0}>
        <table className="tabular-nums" aria-label={type}>
          <thead><tr>{table.headings.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {!table.rows.length && <tr className="report-empty"><td colSpan={table.headings.length} role="status">
              No records for the selected dates.
            </td></tr>}
            {table.rows.map(([name, ...values], i) => (
              <tr key={name + i} className={Math.floor(i / pageSize) !== current - 1 ? "hidden print:table-row" : undefined}>
                <th scope="row"><strong>{name}</strong></th>
                {values.map((v, j) => <td key={table.headings[j + 1]} data-label={table.headings[j + 1]}>
                  {j === values.length - 1 ? <strong>{v}</strong> : v}
                </td>)}
              </tr>
            ))}
          </tbody>
          <tfoot><tr>{table.footer.map((v, i) => (
            <th key={table.headings[i]} data-label={table.headings[i]}><strong>{v}</strong></th>
          ))}</tr></tfoot>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-prose text-muted">{table.note}</p>
        {pages > 0 && <nav className="loan-pages" aria-label="Report pages">
          <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          {Array.from({length: pages}, (_, i) => i + 1).map(number => (
            <button key={number} aria-current={current === number ? "page" : undefined}
              onClick={() => setPage(number)}>{number}</button>
          ))}
          <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </nav>}
      </div>
      <dialog ref={dialog} aria-label="Export report" className="m-auto w-96 max-w-[90vw] rounded-2xl bg-field p-6 text-white backdrop:bg-black/70">
        <h3 className="mb-4 text-lg font-semibold">Export {type}</h3>
        <div className="grid gap-3">
          <button onClick={() => {
            dialog.current?.close();
            downloadCsv([[type, dates, "LKR"], table.headings, ...table.rows, table.footer],
              type.replaceAll(" ", "-") + "-" + end + ".csv");
          }}>Download CSV</button>
          <button onClick={() => { dialog.current?.close(); window.print(); }}>Print / Save as PDF</button>
        </div>
        <button className="mt-5" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>}
  </section>;
}
