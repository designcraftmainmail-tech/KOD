import { useState } from "react";
import Dropdown from "../components/Dropdown";
import InputField from "../components/InputField";
import { useRegister } from "../context/register";
import { cashFlow, periodStart, snapshot, type Books } from "../data/dashboard";
import { asOf, cash, choices } from "../data/register";
import { money } from "../data/assets";
import { downloadCsv } from "../lib/export-loans";
import "../sections/dashboard/dashboard.css";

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
      rows: aging.map(row), footer: row(total),
      note: "Overdue loans · LKR " + cash(overdue) + ". Installments due on the selected date are current.",
    };
  }
  if (type === "Asset Allocation") {
    return {
      headings: ["Asset Category", "Current Value", "Portfolio Percentage"],
      rows: Object.entries(allocation).map(([name, value]) =>
        [name, money(value), portfolio ? (value * 100 / portfolio).toFixed(2) + "%" : "—"]),
      footer: ["Portfolio", money(portfolio), portfolio ? "100.00%" : "—"],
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
  return <section className="financial-report min-w-0 space-y-5 print:text-black">
    <div className="flex flex-wrap items-end gap-4 print:hidden">
      <Dropdown label="Report" value={type} options={choices(reports)} onChange={select} />
      {flow && <InputField type="date" label="From" value={from} max={end || asOf} onChange={e => setFrom(e.target.value)} />}
      <InputField type="date" label={flow ? "Through" : "As of"} value={end} max={asOf} onChange={e => setEnd(e.target.value)} />
      {table && <div className="flex flex-wrap gap-3 sm:ml-auto">
        <button className="dash-chip" onClick={() => downloadCsv([
          [type, dates, "LKR"], table.headings, ...table.rows, table.footer,
        ], type.replaceAll(" ", "-") + "-" + end + ".csv")}>Download CSV</button>
        <button className="dash-chip" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>}
    </div>
    {!table ? <p role="alert">Select valid dates through {asOf}. The start must be on or before the end.</p> :
      <article className="dash-panel p-4 sm:p-6 print:bg-none">
        <h2 className="text-xl font-medium">{type}</h2>
        <p className="mt-1 text-sm text-muted">{dates} · LKR</p>
        <div className="my-5 overflow-x-auto print:overflow-visible">
          <table aria-label={type} className="w-full whitespace-nowrap text-right text-sm tabular-nums print:whitespace-normal print:text-xs [&_tr]:border-b [&_tr]:border-white/10 [&_th]:p-3 [&_td]:p-3 [&_th:first-child]:text-left print:[&_td]:p-1 print:[&_th]:p-1">
            <thead className="text-sky-200 print:text-black"><tr>{table.headings.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map(([name, ...values], i) => <tr key={name + i}>
              <th className="font-normal" scope="row">{name}</th>
              {values.map((v, j) => <td key={table.headings[j + 1]}>{v}</td>)}
            </tr>)}</tbody>
            <tfoot><tr>{table.footer.map((v, i) => <th key={table.headings[i]}>{v}</th>)}</tr></tfoot>
          </table>
        </div>
        <p className="text-sm text-muted">{table.note}</p>
      </article>}
  </section>;
}
