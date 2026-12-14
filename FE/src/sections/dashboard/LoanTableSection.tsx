import { useId, useRef, useState } from "react";
import { useToast } from "../../context/useToast";
import Dropdown from "../../components/Dropdown";
import InputField from "../../components/InputField";
import LoanRow from "../../components/dashboard/LoanRow";
import InstalmentReminder from "../../components/loans/InstalmentReminder";
import { applyDemoPayment, money, sampleLoans, type Loan, type Profile } from "../../data/loans";
import { exportLoans } from "../../lib/export-loans";
import "./loan-table.css";

const statuses = ["All", "Overdue", "Completed", "Due this week"];
const pageSize = 4;

type Props = {
  profile?: Profile;
  records?: Loan[];
  onUpdate?: (loan: Loan) => void;
  onSwitch?: () => void;
  initialSearch?: string;
};

export default function LoanTableSection({ profile = "Borrower", records, onUpdate, onSwitch, initialSearch = "" }: Props) {
  const sponsor = profile === "Sponsor";
  const headingId = useId();
  const toolsId = useId();
  const [toolsOpen, setToolsOpen] = useState(Boolean(initialSearch));
  const showToast = useToast();
  const [localLoans, setLoans] = useState(() => records ? [] : sampleLoans(new Date(), profile));
  const loans = records ?? localLoans;
  const durations = [
    { value: "All", label: "Duration : All" },
    ...[...new Set(loans.map(loan => loan.months))].sort((a, b) => a - b)
      .map(term => ({ value: String(term), label: term + (term === 1 ? " month" : " months") })),
  ];
  const [status, setStatus] = useState("All");
  const [duration, setDuration] = useState("All");
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Loan | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const query = search.trim().toLowerCase();
  const matches = loans.filter(loan =>
    (duration === "All" || loan.months === Number(duration)) &&
    [loan.name, loan.id].some(text => text.toLowerCase().includes(query))
  );
  const byStatus = (value: string) => matches.filter(loan => value === "All" || loan.status === value);
  const filtered = byStatus(status);
  const pages = Math.ceil(filtered.length / pageSize);
  const emptyRows = Math.max(0, page * pageSize - filtered.length);

  function openDialog(loan: Loan | null) {
    setSelected(loan);
    dialog.current?.showModal();
  }

  function printTable() {
    const section = dialog.current?.closest("section");
    dialog.current?.close();
    section?.classList.add("print-selected");
    window.addEventListener("afterprint", () => section?.classList.remove("print-selected"), { once: true });
    window.print();
  }

  return (
    <section aria-label={profile + " loans"} className="loan-section w-full" data-profile={profile}>
      <div className={onSwitch ? "mb-5 flex items-center justify-between min-[75rem]:sr-only" : "mb-5 flex items-center justify-between"}>
        <h2 className="text-xl font-bold">{profile}s Loans</h2>
        <button type="button" aria-expanded={toolsOpen} aria-controls={toolsId}
          aria-label={`Filter ${profile} loans`} onClick={() => setToolsOpen(!toolsOpen)}
          className="grid size-11 cursor-pointer place-items-center rounded-full bg-white/10 aria-expanded:bg-white aria-expanded:text-black min-[75rem]:hidden print:hidden">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7h5m4 0h9M3 17h10m4 0h4" />
            <circle cx="10" cy="7" r="2" /><circle cx="15" cy="17" r="2" />
          </svg>
        </button>
      </div>
      <div className="loan-toolbar">
        <div className="mr-auto flex flex-wrap gap-2">
          {statuses.map(item => (
            <button key={item} type="button" aria-pressed={status === item}
              onClick={() => { setStatus(item); setPage(1); }}>
              {onSwitch && item === "All" ? (sponsor ? "Payouts" : "Loans") : item} ({byStatus(item).length})
            </button>
          ))}
          {onSwitch && <button type="button" className="profile-toggle" onClick={onSwitch}>
            {sponsor ? "Borrower Loans" : "Sponsor Payout"}
          </button>}
        </div>
        <div id={toolsId} className={toolsOpen ? "grid w-full grid-cols-2 gap-3 min-[75rem]:contents" : "hidden min-[75rem]:contents"}>
        <div className="relative col-span-2 min-w-0 min-[75rem]:w-64">
          <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 z-10 size-4 -translate-y-1/2" viewBox="0 0 20 20">
            <circle cx="8" cy="8" r="7" fill="currentColor" />
            <path d="m13 13 6 6" stroke="currentColor" strokeWidth="2" />
          </svg>
          <InputField label={`Search for ${profile} or loan ID`} hideLabel type="search"
            placeholder={`Search for ${profile} or Loan ID`} value={search}
            className="m-0 h-10 rounded-full border-white bg-transparent pl-12 text-xs placeholder:text-white/70 sm:text-xs"
            onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <Dropdown label="Loan duration" options={durations} value={duration}
          onChange={value => { setDuration(value); setPage(1); }} />
        <button type="button" disabled={!filtered.length} onClick={() => openDialog(null)}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 2v11m-4-4 4 4 4-4M3 12v5h14v-5" />
          </svg>
          <span className="max-[24rem]:sr-only">Export CSV/PDF</span>
        </button>
        </div>
      </div>

      <div className="loan-scroll" role="region" aria-label={profile + " loan records"} tabIndex={0}>
        <table>
          <caption className="sr-only">Loans matching the selected filters</caption>
          <thead>
            <tr>
              <th scope="col">Loan ID &amp; Issue Date</th>
              <th scope="col">{profile} Profile</th>
              <th scope="col">Principal {sponsor ? "Received" : "Issued"}</th>
              <th scope="col" className="text-center">Interest Rate &amp; Method</th>
              <th scope="col">Next Payment Due &amp; Date</th>
              <th scope="col" className="text-right">Progress</th>
              <th scope="col" className="text-right">
                {sponsor ? <><span className="max-[36rem]:sr-only">Record </span>Payment</> : "Alert"}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((loan, index) => (
              <LoanRow key={loan.id} loan={loan} sponsor={sponsor} onAction={openDialog}
                hiddenOnScreen={Math.floor(index / pageSize) !== page - 1} />
            ))}
            {emptyRows > 0 && (
              <tr aria-hidden="true" className="print:hidden"
                style={{ height: `calc(var(--loan-row-height) * ${emptyRows})` }}>
                <td colSpan={7} />
              </tr>
            )}
          </tbody>
        </table>
        {!pages && <p className="absolute inset-0 grid place-items-center" role="status">No loans match these filters.</p>}
      </div>
      <p role="status" className="sr-only">
        {pages > 0 && `${filtered.length} loans, page ${page} of ${pages}`}
      </p>
      {pages > 0 ? (
        <nav className="loan-pages" aria-label={profile + " loan pages"}>
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map(number => (
            <button key={number} aria-current={page === number ? "page" : undefined}
              onClick={() => setPage(number)}>{number}</button>
          ))}
          <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      ) : <div aria-hidden="true" className="h-9" />}
      <dialog ref={dialog} aria-labelledby={headingId} onClose={() => setSelected(null)} className="m-auto w-96 max-w-[90vw] rounded-2xl bg-field p-6 text-white backdrop:bg-black/70">
        {selected && !sponsor ? (
          <InstalmentReminder loan={selected} headingId={headingId} close={() => dialog.current?.close()} />
        ) : <>
        <h3 id={headingId} className="mb-4 text-lg font-semibold">
          {selected && sponsor && "Record Payment · "}
          {selected ? selected.id + " · " + selected.status : "Export filtered loans"}
        </h3>
        {selected ? (
          <p>{selected.name} · {selected.payment ? money(selected.payment) + " due " : ""}{selected.due}</p>
        ) : (
          <div className="grid gap-3">
            <button onClick={() => { dialog.current?.close(); exportLoans(filtered, profile); }}>Download CSV</button>
            <button onClick={printTable}>Print / Save as PDF</button>
          </div>
        )}
        {selected?.settlement && (
          <div className="mt-3 text-sm text-muted">
            <p>{selected.settlement.method} · {money(selected.settlement.amount)}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{selected.settlement.notes}</p>
          </div>
        )}
        {selected && sponsor && (
          <form className="mt-4 grid gap-3" onSubmit={event => {
            event.preventDefault();
            const amount = Number(new FormData(event.currentTarget).get("amount"));
            if (!Number.isFinite(amount) || amount < .01 || amount > selected.payment) return;
            const updated = applyDemoPayment(selected, amount);
            if (onUpdate) onUpdate(updated);
            else setLoans(current => current.map(loan => loan.id === updated.id ? updated : loan));
            if (status !== "All" && status !== updated.status && filtered.length % pageSize === 1) {
              setPage(Math.max(1, page - 1));
            }
            dialog.current?.close();
            showToast("success", "Demo payment recorded for " + updated.id);
          }}>
            <InputField label="Payment amount (LKR)" name="amount" type="number"
              min="0.01" step="0.01" max={selected.payment} defaultValue={selected.payment} required />
            <p className="text-xs text-muted">Demo only. Changes reset when you leave this page.</p>
            <button type="submit">Record Payment</button>
          </form>
        )}
        <button className="mt-5" onClick={() => dialog.current?.close()}>Close</button>
        </>}
      </dialog>
    </section>
  );
}
