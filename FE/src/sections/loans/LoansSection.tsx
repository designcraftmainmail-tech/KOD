import { useRef, useState } from "react";
import { Link } from "react-router";
import { useToast } from "../../context/useToast";
import { sampleLoans, type Loan, type Profile } from "../../data/loans";
import { months } from "../../data/payments";
import Dropdown from "../../components/Dropdown";
import LoanSummary from "../../components/loans/LoanSummary";
import NewLoanDrawer from "../../components/loans/NewLoanDrawer";
import PaymentQueue from "../../components/payments/PaymentQueue";
import LoanTableSection from "../dashboard/LoanTableSection";
import "../dashboard/dashboard.css";
import "../payments/payments.css";
import "./loans.css";

function isoDay(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function queueItems(loans: Loan[], sponsor: boolean) {
  return loans.filter(row => row.payment > 0).map(row => ({
    id: row.id, name: row.name, date: isoDay(row.dueDate), sponsor,
    amount: sponsor ? -row.payment : row.payment,
    category: sponsor ? "Sponsor Payout" as const : "Loan Payment" as const,
    status: "Pending" as const,
  }));
}

export default function LoansSection() {
  const [month, setMonth] = useState(months[0].value);
  const [profile, setProfile] = useState<Profile>("Borrower");
  const [creating, setCreating] = useState(false);
  const [nextId, setNextId] = useState(9089);
  const [updates, setUpdates] = useState<Record<string, Loan[]>>({});
  const [filter, setFilter] = useState({ id: "", revision: 0 });
  const table = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const today = new Date(month + "-14T00:00:00");
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const loans: Loan[] = updates[month] ?? sampleLoans(today);
  const sponsors: Loan[] = updates[month + "-sponsors"] ?? sampleLoans(today, "Sponsor");
  const queue = [...queueItems(loans, false), ...queueItems(sponsors, true)]
    .sort((a, b) => a.date.localeCompare(b.date));

  function showTable(next: Profile, id = "") {
    setProfile(next);
    setFilter(previous => ({ id, revision: previous.revision + 1 }));
  }

  return (
    <section className="loans-workspace mx-auto max-w-[110rem]">
      <div className="mb-5 print:hidden">
        <div className="flex justify-center gap-4 py-3">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Loans</strong>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Dropdown label="Loan month" value={month} options={months.slice(0, 12)}
            onChange={value => { setMonth(value); showTable(profile); }} />
          <button className="cursor-pointer rounded-full bg-white px-5 py-2 text-black" onClick={() => setCreating(true)}>+ New Loan</button>
        </div>
      </div>
      <div className="loans-layout">
        <LoanSummary loans={loans} sponsors={sponsors} date={end} />
        <div className="loan-register" ref={table}>
          <LoanTableSection key={filter.revision} profile={profile}
            records={profile === "Sponsor" ? sponsors : loans} initialSearch={filter.id}
            onSwitch={() => showTable(profile === "Sponsor" ? "Borrower" : "Sponsor")}
            onUpdate={updated => setUpdates(previous => ({
              ...previous, [month + "-sponsors"]: sponsors.map(row => row.id === updated.id ? updated : row),
            }))} />
        </div>
        <PaymentQueue showPaymentsLink rows={queue} today={isoDay(today)} onView={item => {
          showTable(item.sponsor ? "Sponsor" : "Borrower", item.id);
          setTimeout(() => table.current?.scrollIntoView({ block: "nearest" }), 0);
        }} />
      </div>
      {creating && <NewLoanDrawer month={month} sequence={nextId} initialProfile={profile}
        borrowers={loans} sponsors={sponsors}
        onClose={() => setCreating(false)} onAdd={(loan, target) => {
          const sponsor = target === "Sponsor";
          const key = sponsor ? month + "-sponsors" : month;
          setUpdates(previous => ({ ...previous, [key]: [loan, ...(sponsor ? sponsors : loans)] }));
          setNextId(current => current + 1);
          showTable(target);
          toast("success", "Demo loan added for " + loan.name);
        }} />}
    </section>
  );
}
