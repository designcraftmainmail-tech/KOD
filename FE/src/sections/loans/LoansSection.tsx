import PaymentDrawer from "../../components/payments/PaymentDrawer";
import { monthCutoff } from "../../data/register";
import { balances } from "../../data/borrowers";
import { useRegister } from "../../context/register";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { useToast } from "../../context/useToast";
import { type Loan, type Profile } from "../../data/loans";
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
  const [pay,setPay]=useState<number>();
  const {people,contracts,setJournal} = useRegister();
  const [filter, setFilter] = useState({ id: "", revision: 0 });
  const table = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const today = new Date(monthCutoff(month) + "T00:00:00");
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const all = people.flatMap(p=>balances(p,month));
  const sponsors = all.filter(l=>l.agreement?.kind==="Sponsor" || l.agreement?.kind==="Borrowing");
  const loans = all.filter(l=>!sponsors.includes(l));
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
          <button className="cursor-pointer rounded-full bg-white px-5 py-2 text-black" onClick={() => setCreating(true)}>+ New Agreement</button>
        </div>
      </div>
      <div className="loans-layout">
        <LoanSummary loans={loans.filter(l=>l.agreement?.kind==="Loan")} sponsors={sponsors.filter(l=>l.agreement?.kind==="Sponsor")} date={end} />
        <div className="loan-register" ref={table}>
          <LoanTableSection key={filter.revision} profile={profile}
            records={profile === "Sponsor" ? sponsors : loans} initialSearch={filter.id}
            onSwitch={() => showTable(profile === "Sponsor" ? "Borrower" : "Sponsor")}
            onRecord={setPay} />
        </div>
        <PaymentQueue showPaymentsLink rows={queue} today={isoDay(today)} onView={item => {
          showTable(item.sponsor ? "Sponsor" : "Borrower", item.id);
          setTimeout(() => table.current?.scrollIntoView({ block: "nearest" }), 0);
        }} />
      </div>
      {pay && <PaymentDrawer agreement={pay} onClose={()=>setPay(undefined)} onSave={row=>{
        setJournal(prev=>[row,...prev]);setPay(undefined);toast("success","Saved "+row.receiptNo);
      }}/>}
      {creating && <NewLoanDrawer month={month} sequence={Math.max(0,...contracts.map(a=>a.key))+1} initialProfile={profile}
        onClose={() => setCreating(false)} onAdd={(loan, target) => {
          showTable(target);
          toast("success", "Agreement added for " + loan.name);
        }} />}
    </section>
  );
}
