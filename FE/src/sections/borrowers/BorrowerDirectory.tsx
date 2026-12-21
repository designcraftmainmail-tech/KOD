import { partyTypes } from "../../data/borrowers";
import { useRegister } from "../../context/register";
import { matches, type PartyType } from "../../data/borrowers";
import { useState } from "react";
import { Link } from "react-router";
import { balances, type Person } from "../../data/borrowers";
import { money } from "../../data/loans";
import { months } from "../../data/payments";
import { useToast } from "../../context/useToast";
import InputField from "../../components/InputField";
import Dropdown from "../../components/Dropdown";
import { Avatar } from "../../components/borrowers/Directory";
import CreateAccountDrawer from "../../components/borrowers/CreateAccountDrawer";
import ProfileDrawer from "../../components/borrowers/ProfileDrawer";
import "../dashboard/dashboard.css";
import "../payments/payments.css";
import "./borrowers.css";

const statuses = ["All", "Active", "Blocked"] as const;
type Status = typeof statuses[number];

export default function BorrowerDirectory() {
  const {people,setPeople} = useRegister();
  const [role, setRole] = useState<PartyType>("Borrower");
  const [month, setMonth] = useState(months[0].value);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("All");
  const [selected, setSelected] = useState("");
  const [creating, setCreating] = useState(false);
  const toast = useToast();
  const current = people.find(person => person.id === selected);
  const group = people.filter(person => matches(person.role,role));
  const blocked = group.filter(person => person.blocked).length;
  const counts = { All: group.length, Active: group.length - blocked, Blocked: blocked };
  const search = query.trim().toLowerCase();
  const results = group.filter(person =>
    (status === "All" || person.blocked === (status === "Blocked")) &&
    [person.name, person.id, person.phone, person.email].some(field => field.toLowerCase().includes(search))
  );

  function reset(next: PartyType) {
    setRole(next);
    setQuery("");
    setStatus("All");
  }

  function create(person: Person) {
    setPeople(previous => [person, ...previous]);
    reset(person.role);
    setSelected(person.id);
    toast("success", "Demo profile created for " + person.name);
  }

  return (
    <section className="people mx-auto max-w-[88rem] py-4">
      <div className="print:hidden">
        <div className="mb-7 flex items-center justify-center gap-4">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Borrower_2</strong>
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="grid w-full sm:grid-cols-5 rounded-2xl bg-field p-1 text-sm sm:w-auto">
            {partyTypes.map(item =>
              <button key={item} aria-pressed={role === item} onClick={() => reset(item)}
                className="min-h-10 cursor-pointer rounded-full px-2 hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-black sm:px-5">
                {item}
                <span className="block text-xs sm:ml-2 sm:inline">
                  {people.filter(person => matches(person.role,item) && !person.blocked).length}/{people.filter(person => matches(person.role,item)).length}
                  <span> active</span>
                </span>
              </button>)}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Dropdown<string> label="Statement month" options={months.slice(0, 12)} value={month} onChange={setMonth} />
            <button className="min-h-10 cursor-pointer rounded-full bg-white px-5 font-medium text-black hover:bg-sky-100"
              onClick={() => setCreating(true)}>+ New {role}</button>
          </div>
        </div>
        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-4" aria-label="Filter by account status">
          {statuses.map(item => (
            <button key={item} aria-pressed={status === item} onClick={() => setStatus(item)}
              className="dash-panel flex cursor-pointer flex-col gap-3 p-4 text-left hover:bg-white/5 aria-pressed:bg-sky-900/60 sm:p-6">
              <span className="flex items-center gap-2">
                {item !== "All" && <span className={item === "Active" ? "size-2 rounded-full bg-emerald-400" : "size-2 rounded-full bg-red-400"} />}
                {item}{item === "All" && <span className="hidden sm:inline">{role}s</span>}
              </span>
              <strong className="text-2xl font-medium tabular-nums sm:text-3xl">{counts[item]}</strong>
            </button>
          ))}
        </div>
        <div className="rounded-3xl bg-linear-to-br from-sky-950 to-sky-950/30 p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-medium">{role} directory <span className="ml-2 text-sm text-sky-200" aria-live="polite">({results.length})</span></h2>
            <div className="w-full sm:max-w-96">
              <InputField type="search" label="Search directory" hideLabel value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search name, ID, phone or email" className="rounded-full bg-black/20" />
            </div>
          </div>
          <div className="directory-columns hidden px-4 pb-3 text-sky-100/80 md:grid" aria-hidden="true">
            <span>Name</span><span>Party Type</span><span>Phone</span><span>Open agreements</span>
            <span>Outstanding</span><span>Status</span>
          </div>
          <ul className="divide-y divide-white/10">
            {results.map(person => {
              const open = balances(person, month).filter(loan => loan.payment > 0);
              const outstanding = open.reduce((sum, loan) => sum + loan.principal - loan.paid, 0);
              return (
                <li key={person.id}>
                  <button className="directory-columns grid w-full cursor-pointer items-center rounded-xl py-4 text-left hover:bg-white/5 focus-visible:bg-white/10 md:px-4"
                    aria-haspopup="dialog" onClick={() => setSelected(person.id)}>
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar name={person.name} photo={person.photo} />
                      <span className="min-w-0">
                        <strong className="block text-sm font-medium wrap-anywhere">{person.name}</strong>
                        <span className="text-muted">{person.id}</span>
                      </span>
                    </span>
                    <span>{person.role}</span><span className="wrap-anywhere max-md:col-span-full max-md:row-start-2 max-md:pl-14">{person.phone}</span>
                    <span className="max-md:col-span-full max-md:row-start-3 max-md:pl-14">
                      <span className="text-muted md:hidden">Open agreements&#x3000;</span>{open.length}
                    </span>
                    <span className="font-medium wrap-anywhere tabular-nums max-md:col-span-full max-md:row-start-4 max-md:pl-14">
                      <span className="text-muted md:hidden">Outstanding&#x3000;</span>{money(outstanding)}
                    </span>
                    <span className={person.blocked ? "text-red-300" : "text-emerald-300"}>{person.blocked ? "Blocked" : "Active"}</span>
                    <span className="text-xl text-sky-200" aria-hidden="true">›</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!results.length && <div className="py-12 text-center">
            <p>No matching {role.toLowerCase()}s</p>
            <button className="mt-3 cursor-pointer underline" onClick={() => reset(role)}>Clear filters</button>
          </div>}
        </div>
      </div>
      {creating && <CreateAccountDrawer people={people} initialRole={role} close={() => setCreating(false)} save={create} />}
      {current && <ProfileDrawer person={current} month={month} close={() => setSelected("")}
        update={next => setPeople(previous => previous.map(item => item.id === next.id ? next : item))} />}
    </section>
  );
}
