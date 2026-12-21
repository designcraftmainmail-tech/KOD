import {useRegister} from "../../context/register";
import PaymentDrawer from "../payments/PaymentDrawer";
import type {Entry} from "../../data/journal";
import { useRef, useState } from "react";
import { balances, type Person } from "../../data/borrowers";
import { displayDate } from "../../data/payments";
import { money } from "../../data/loans";
import { downloadCsv } from "../../lib/export-loans";
import InputField from "../InputField";
import TableFilter from "../TableFilter";

type Props = { person: Person; month: string };

export default function RecentPayments({ person, month }: Props) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const {journal,setJournal}=useRegister();
  const [reverse,setReverse]=useState<Entry>();
  const dialog = useRef<HTMLDialogElement>(null);
  const loans = balances(person, month);
  const rows = person.payments.flatMap(item => {
    const loan = loans.find(loan => loan.id === item.loanId);
    if (!loan || item.date.slice(0, 7) > month || !item.loanId.toLowerCase().includes(search.trim().toLowerCase())) return [];
    const paid = person.payments.reduce((sum, other) =>
      sum + (other.loanId === item.loanId && other.date <= item.date ? other.principal : 0), 0);
    return [{ ...item, loan, paid, progress: Math.floor(100 * paid / loan.principal) }];
  }).sort((a, b) => b.date.localeCompare(a.date));
  const visible = rows.filter(item => filter === "All" || (filter === "Completed" ? item.loan.payment === 0 : item.loan.payment > 0));
  const pages = Math.ceil(visible.length / 4);
  const current = Math.max(1, Math.min(page, pages));
  const reversible=journal.filter(p=>p.status==="Confirmed"&&!p.reversalOf&&!journal.some(r=>r.reversalOf===p.id));
  return (
    <>
      <div className="dash-panel mt-3 bg-white/5 p-4">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <TableFilter label="Recent payment status" value={filter}
            options={["All", "Completed", "Running"].map(value => ({ value, label: value }))}
            onChange={value => { setFilter(value); setPage(1); }} />
          <div className="ml-auto">
            <InputField hideLabel label="Search payments" type="search" placeholder="Search by loan ID" value={search}
              onChange={event => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-full bg-transparent text-xs sm:text-xs" />
          </div>
          <button className="dash-chip" disabled={!visible.length} onClick={() => dialog.current?.showModal()}>↓ Export CSV/PDF</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left">
            <thead><tr>{["Loan ID & Date", "Interest Rate", "Payment", "Progress", "Balance", "Actions"].map(title =>
              <th key={title} scope="col">{title}</th>)}</tr></thead>
            <tbody>
              {visible.map((row, i) => (
            <tr key={row.id} className={Math.floor(i / 4) === current - 1 ? "" : "hidden print:table-row"}>
                  <td data-label="Loan ID & Date">{row.loanId}<small>{displayDate(row.date)}</small></td>
                  <td data-label="Interest Rate">{row.loan.rate}<small>{row.loan.method}</small></td>
                  <td data-label="Payment">{money(row.amount)}</td>
                  <td data-label="Progress" className="w-1/4 text-right">{money(row.paid)}<small>{row.progress}% paid</small>
                    <progress max={100} value={row.progress} aria-label="Repaid" /></td>
                  <td data-label="Balance">{money(row.loan.principal - row.paid)}</td>
                  <td data-label="Actions">
                    {reversible.some(p=>p.receiptNo===row.id)?
                      <button className="dash-chip" onClick={()=>setReverse(reversible.find(p=>p.receiptNo===row.id))}>Reverse</button>:row.id}
                  </td>
            </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && <p className="py-6 text-center">No matching payments</p>}
        {pages > 1 && <nav className="mt-3 flex justify-end gap-2 print:hidden" aria-label="Recent payments">
          <button className="dash-chip" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          <span className="self-center">{current} / {pages}</span>
          <button className="dash-chip" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </nav>}
      </div>
      {reverse&&<PaymentDrawer reverse={reverse} onClose={()=>setReverse(undefined)} onSave={row=>{
        setJournal(prev=>[row,...prev]);setReverse(undefined);
      }}/>}
      <dialog className="payment-dialog" ref={dialog} aria-label="Export payments">
        <h3 className="text-lg">Export payments</h3>
          <button className="dash-chip" onClick={() => {
            downloadCsv([["Loan ID", "Date", "Payment", "Progress (%)", "Balance"], ...visible.map(item =>
              [item.loanId, item.date, item.amount, item.progress, item.loan.principal - item.paid])], person.id + "-payments.csv");
            dialog.current?.close();
          }}>Download CSV</button>
          <button className="dash-chip" onClick={() => { dialog.current?.close(); window.print(); }}>Print / Save as PDF</button>
        <button className="dash-chip" onClick={() => dialog.current?.close()}>Cancel</button>
      </dialog>
    </>
  );
}
