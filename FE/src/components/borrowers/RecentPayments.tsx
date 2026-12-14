import { useRef, useState } from "react";
import { balances, type Instalment, type Person } from "../../data/borrowers";
import { displayDate } from "../../data/payments";
import { money } from "../../data/loans";
import { downloadCsv } from "../../lib/export-loans";
import InputField from "../InputField";

type Props = { person: Person; month: string; update: (person: Person) => void };

export default function RecentPayments({ person, month, update }: Props) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [action, setAction] = useState<"Edit" | "Delete" | "Export">("Export");
  const [entry, setEntry] = useState<Instalment>();
  const dialog = useRef<HTMLDialogElement>(null);
  const loans = balances(person, month);
  const rows = person.payments.flatMap(item => {
    const loan = loans.find(loan => loan.id === item.loanId);
    if (!loan || item.date.slice(0, 7) > month || !item.loanId.toLowerCase().includes(search.trim().toLowerCase())) return [];
    const paid = person.payments.reduce((sum, other) =>
      sum + (other.loanId === item.loanId && other.date <= item.date ? other.amount : 0), 0);
    return [{ ...item, loan, paid, progress: Math.floor(100 * paid / loan.principal) }];
  }).sort((a, b) => b.date.localeCompare(a.date));
  const visible = rows.filter(item => filter === "All" || (filter === "Completed" ? item.loan.payment === 0 : item.loan.payment > 0));
  const pages = Math.ceil(visible.length / 4);
  const current = Math.max(1, Math.min(page, pages));
  const selectedLoan = person.loans.find(loan => loan.id === entry?.loanId);
  const max = (selectedLoan?.principal ?? 0) - person.payments.reduce((sum, item) =>
    sum + (item.loanId === entry?.loanId && item.id !== entry?.id ? item.amount : 0), 0);

  function open(mode: typeof action, item?: Instalment) {
    setEntry(item);
    setAction(mode);
    dialog.current?.showModal();
  }

  return (
    <>
      <div className="dash-panel mt-3 bg-white/5 p-4">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {["All", "Completed", "Running"].map(label => (
            <button key={label} className="dash-chip" aria-pressed={filter === label}
              onClick={() => { setFilter(label); setPage(1); }}>{label}</button>
          ))}
          <div className="ml-auto">
            <InputField hideLabel label="Search payments" type="search" placeholder="Search by loan ID" value={search}
              onChange={event => { setSearch(event.target.value); setPage(1); }} className="h-9 rounded-full bg-transparent text-xs sm:text-xs" />
          </div>
          <button className="dash-chip" disabled={!visible.length} onClick={() => open("Export")}>↓ Export CSV/PDF</button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left">
            <thead><tr>{["Loan ID & Date", "Interest Rate", "Payment", "Progress", "Balance", "Edit / Delete"].map(title =>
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
                  <td data-label="Edit / Delete">{(["Edit", "Delete"] as const).map(mode => (
                    <button key={mode} aria-label={mode + " " + row.id} className="size-8 cursor-pointer rounded-full hover:bg-white/10"
                      onClick={() => open(mode, row)}>
                      <svg aria-hidden="true" className="mx-auto size-4" viewBox="0 0 24 24" fill="none" strokeWidth="2" stroke={mode === "Edit" ? "currentColor" : "var(--color-red-400)"}>
                        <path d={mode === "Edit" ? "M3 17L17 3l4 4L7 21H3ZM14 6l4 4" : "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"} />
                      </svg>
                    </button>
                  ))}</td>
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
      <dialog className="payment-dialog" ref={dialog} aria-label={action + " payments"}>
        <h3 className="text-lg">{action} {entry?.id ?? "payments"}</h3>
        {entry ? (
          <form className="grid gap-3" onSubmit={event => {
            event.preventDefault();
            const amount = Number(new FormData(event.currentTarget).get("amount"));
            const payments = action === "Delete" ? person.payments.filter(item => item.id !== entry.id)
              : person.payments.map(item => item.id === entry.id ? { ...item, amount } : item);
            update({ ...person, payments });
            dialog.current?.close();
          }}>
            {action === "Delete" ? <p>Remove this demo payment of {money(entry.amount)}?</p> :
              <InputField key={entry.id} label="Payment amount (LKR)" type="number" name="amount" defaultValue={entry.amount} required min="1" max={max} />}
            <button className="dash-chip">{action === "Delete" ? "Confirm delete" : "Save changes"}</button>
          </form>
        ) : <>
          <button className="dash-chip" onClick={() => {
            downloadCsv([["Loan ID", "Date", "Payment", "Progress (%)", "Balance"], ...visible.map(item =>
              [item.loanId, item.date, item.amount, item.progress, item.loan.principal - item.paid])], person.id + "-payments.csv");
            dialog.current?.close();
          }}>Download CSV</button>
          <button className="dash-chip" onClick={() => { dialog.current?.close(); window.print(); }}>Print / Save as PDF</button>
        </>}
        <button className="dash-chip" onClick={() => dialog.current?.close()}>Cancel</button>
      </dialog>
    </>
  );
}
