import { useRef, useState } from "react";
import { displayDate, type Payment } from "../../data/payments";
import { downloadCsv } from "../../lib/export-loans";
import InputField from "../InputField";
import TableFilter from "../TableFilter";
import PaymentProfile from "./PaymentProfile";

const colors = {
  Confirmed: "border-green-700 text-green-300",
  Pending: "border-amber-500 text-amber-300",
  Returned:"border-red-700 text-red-300", Cancelled: "border-red-700 text-red-300",
};

export default function PaymentTable({ rows, onView }: { rows: Payment[]; onView: (payment: Payment) => void }) {
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const matches = rows.filter(row => ([row.name,row.code,row.receiptNo,row.accountName,row.kind,row.category].join(" ")).toLowerCase().includes(search.trim().toLowerCase()));
  const filter = (value: string) => matches.filter(row => value === "All" || row.status === value);
  const filtered = filter(status);
  const pages = Math.ceil(filtered.length / 4);
  const current = Math.max(1, Math.min(page, pages));

  function exportCsv() {
    dialog.current?.close();
    downloadCsv([
      ["Receipt", "Date", "Name","Agreement / Asset","Type","Account", "Category", "Method", "Amount (LKR)", "Status"],
      ...filtered.map(row => [row.receiptNo, row.date, row.name,row.code,row.kind,row.accountName, row.category, row.method, row.amount, row.status]),
    ], "payments.csv");
  }

  return (
    <section className="payment-table rounded-3xl p-5" aria-label="Payment history">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <div className="mr-auto flex flex-wrap gap-1 max-[36rem]:w-full">
          <TableFilter label="Payment status" value={status}
            options={["All", ...Object.keys(colors)].map(value => ({
              value, label: value + " (" + filter(value).length + ")",
            }))}
            onChange={value => { setStatus(value); setPage(1); }} />
        </div>
        <InputField hideLabel type="search" label="Search payments" placeholder="Search by name or loan ID"
          value={search} onChange={event => { setPage(1); setSearch(event.target.value); }}
          className="h-9 rounded-full bg-transparent text-xs sm:text-xs" />
        <button disabled={!filtered.length} className="dash-chip" onClick={() => dialog.current?.showModal()}>↓ Export CSV/PDF</button>
      </div>
      <div className="overflow-x-auto"><table className="mt-5 w-full text-left">
        <thead>
          <tr>{["Receipt & Date", "Party / Agreement", "Transaction Type","Account", "Payment Method", "Amount", "Status", "Actions"].map(title =>
            <th key={title} scope="col" className="font-normal">{title}</th>)}</tr>
        </thead>
        <tbody>
          {filtered.map((row, index) => (
            <tr key={row.id} className={Math.floor(index / 4) !== current - 1 ? "hidden print:table-row" : ""}>
              <td><b>{row.receiptNo}</b><small className="block">{displayDate(row.date)}</small></td>
              <td><PaymentProfile row={row} /></td>
              <td>{row.kind}</td><td>{row.accountName}</td><td>{row.method}</td>
              <td className={row.amount > 0 ? "text-emerald-300" : "text-red-300"}>
                {row.amount > 0 && "+"}{row.amount.toLocaleString("en-US")} <small>LKR</small>
              </td>
              <td><span className={`inline-block rounded-full border px-2 py-1 text-xs ${colors[row.status]}`}>● {row.status}</span></td>
              <td><button className="size-10 cursor-pointer rounded-full text-2xl hover:bg-white/10" aria-label={"View " + row.receiptNo} onClick={() => onView(row)}>›</button></td>
            </tr>
          ))}
          {!filtered.length && <tr><td colSpan={8} className="text-center text-muted">No matching payments</td></tr>}
          {Array.from({ length: current * 4 - (filtered.length || 1) }, (_, i) => (
            <tr key={i} aria-hidden="true" className="print:hidden"><td colSpan={8} /></tr>
          ))}
        </tbody>
      </table></div>
      <nav aria-label="Payment pages" className="mt-4 flex justify-end gap-1 print:hidden">
        <button className="dash-chip" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} className="dash-chip" aria-pressed={current === i + 1} onClick={() => setPage(i + 1)}>{i + 1}</button>
        ))}
        <button className="dash-chip" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</button>
      </nav>
      <dialog ref={dialog} className="payment-dialog" aria-label="Export filtered payments">
        <button className="dash-chip" onClick={exportCsv}>Download CSV</button>
        <button className="dash-chip" onClick={() => { dialog.current?.close(); window.print(); }}>Print / Save as PDF</button>
        <button className="dash-chip" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </section>
  );
}
