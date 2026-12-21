import { Link } from "react-router";
import TableFilter from "../components/TableFilter";
import { downloadCsv } from "../lib/export-loans";
import "../sections/dashboard/loan-table.css";
import { asOf } from "../data/register";

import { useEffect, useId, useRef, useState } from "react";
import Dropdown from "../components/Dropdown";
import DrawerHeader from "../components/DrawerHeader";
import InputField from "../components/InputField";
import { useRegister } from "../context/register";
import { accountTypes, cash, choices, type Account } from "../data/register";
import "../sections/dashboard/dashboard.css";
import "../sections/payments/payments.css";
import "./accounts.css";

const dateLabel = new Intl.DateTimeFormat("en-GB", { day:"2-digit", month:"short", year:"numeric", timeZone:"UTC" });

export default function AccountsPage(){
  const {ledger,setLedger}=useRegister();
  const [query,search]=useState("");
  const [kind,filter]=useState("All types");
  const [status,select]=useState("All statuses");
  const [edit,open]=useState<Account|null>(null);
  const matches = ledger.filter(a => (kind === "All types" || kind === a.kind)
    && (a.id + " " + a.name).toLowerCase().includes(query.trim().toLowerCase()));
  const byStatus = (value: string) => matches.filter(a => value === "All statuses" || a.active === (value === "Active"));
  const filtered = byStatus(status);
  const toolsId = useId();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [page, setPage] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const pageSize = 4;
  const pages = Math.ceil(filtered.length / pageSize);
  const emptyRows = Math.max(0, page * pageSize - filtered.length);
  const statusOptions = ["All statuses", "Active", "Inactive"].map(value => ({
    value, label: (value === "All statuses" ? "All" : value) + " (" + byStatus(value).length + ")",
  }));

  function exportAccounts() {
    dialog.current?.close();
    downloadCsv([
      ["Account ID", "Opening Date", "Account", "Type", "Opening Balance (LKR)", "Current Balance (LKR)", "Status"],
      ...filtered.map(a => [a.id, a.openingOn, a.name, a.kind, a.opening / 100, (a.opening + a.movement) / 100, a.active ? "Active" : "Inactive"]),
    ], "accounts-" + asOf + ".csv");
  }

  return <section className="mx-auto min-w-0 max-w-[110rem]">
    <div className="mb-5 print:hidden">
      <div className="flex justify-center gap-4 py-3">
        <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
        <span>/</span><strong>Accounts</strong>
      </div>
      <div className="flex justify-end">
        <button className="cursor-pointer rounded-full bg-white px-5 py-2 text-black hover:bg-neutral-200" onClick={()=>open({
          id:Math.max(0,...ledger.map(a=>a.id))+1,name:"",kind:"Cash",openingOn:"",opening:0,movement:0,active:true
        })}>+ New Account</button>
      </div>
    </div>
    <section className="loan-section accounts-register w-full" aria-label="Accounts">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-bold">Accounts</h2>
        <button type="button" aria-expanded={toolsOpen} aria-controls={toolsId}
          aria-label="Filter accounts" onClick={() => setToolsOpen(!toolsOpen)}
          className="grid size-11 cursor-pointer place-items-center rounded-full bg-white/10 aria-expanded:bg-white aria-expanded:text-black min-[75rem]:hidden print:hidden">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7h5m4 0h9M3 17h10m4 0h4" />
            <circle cx="10" cy="7" r="2" /><circle cx="15" cy="17" r="2" />
          </svg>
        </button>
      </div>
      <div className="loan-toolbar">
        <div className="loan-status mr-auto flex flex-wrap gap-2">
          <TableFilter label="Account status" options={statusOptions} value={status} buttonClassName=""
            onChange={value => { select(value); setPage(1); }} />
        </div>
        <div id={toolsId} className={toolsOpen ? "grid w-full grid-cols-2 gap-3 min-[75rem]:contents" : "hidden min-[75rem]:contents"}>
        <div className="relative col-span-2 min-w-0 min-[75rem]:w-64">
          <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 z-10 size-4 -translate-y-1/2" viewBox="0 0 20 20">
            <circle cx="8" cy="8" r="7" fill="currentColor" />
            <path d="m13 13 6 6" stroke="currentColor" strokeWidth="2" />
          </svg>
          <InputField label="Search for account or ID" hideLabel type="search"
            placeholder="Search for Account or ID" value={query}
            className="m-0 h-10 rounded-full border-white bg-transparent pl-12 text-xs placeholder:text-white/70 sm:text-xs"
            onChange={event => { search(event.target.value); setPage(1); }} />
        </div>
        <Dropdown label="Account type" options={choices(["All types", ...accountTypes])} value={kind}
          onChange={value => { filter(value); setPage(1); }} />
        <button type="button" disabled={!filtered.length} onClick={() => dialog.current?.showModal()}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 2v11m-4-4 4 4 4-4M3 12v5h14v-5" />
          </svg>
          <span className="max-[24rem]:sr-only">Export CSV/PDF</span>
        </button>
        </div>
      </div>

      <div className="loan-scroll" role="region" aria-label="Account records" tabIndex={0}>
        <table>
          <caption className="sr-only">Accounts matching the selected filters</caption>
          <thead>
            <tr>
              <th scope="col">Account ID &amp; Opening Date</th>
              <th scope="col">Account Profile</th>
              <th scope="col">Opening Balance</th>
              <th scope="col" className="text-center">Account Type</th>
              <th scope="col">Current Balance</th>
              <th scope="col" className="text-right">Status</th>
              <th scope="col" className="text-right">Edit</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a, index) => (
              <tr key={a.id} className={Math.floor(index / pageSize) !== page - 1 ? "hidden print:table-row" : undefined}>
                <th scope="row">
                  <strong>{a.id}</strong>
                  <span>{dateLabel.format(new Date(a.openingOn))}</span>
                </th>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="borrower-avatar" aria-hidden="true">
                      {a.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <strong>{a.name}</strong>
                      <div className="min-[75rem]:hidden print:hidden">
                        <small>{a.kind} · ID {a.id}</small>
                        <small>{dateLabel.format(new Date(a.openingOn))}</small>
                      </div>
                    </div>
                  </div>
                </td>
                <td><strong>LKR {cash(a.opening)}</strong></td>
                <td className="text-center"><strong>{a.kind}</strong></td>
                <td>
                  <strong>LKR {cash(a.opening + a.movement)}</strong>
                  <small className="min-[75rem]:hidden print:hidden">Opening · LKR {cash(a.opening)}</small>
                </td>
                <td className="text-right"><b>{a.active ? "Active" : "Inactive"}</b></td>
                <td className="text-right">
                  <button type="button" aria-label={"Edit " + a.name} onClick={() => open(a)}
                    className="inline-grid size-10 cursor-pointer place-items-center rounded-full hover:bg-white/10 focus-visible:bg-white/20">
                    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3 17.25V21h3.75L18 9.75 14.25 6 3 17.25ZM20.7 7.05a1 1 0 0 0 0-1.42l-2.33-2.33a1 1 0 0 0-1.42 0L15.3 4.95l3.75 3.75Z" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
            {emptyRows > 0 && (
              <tr aria-hidden="true" className="print:hidden"
                style={{ height: `calc(var(--loan-row-height) * ${emptyRows})` }}>
                <td colSpan={7} />
              </tr>
            )}
          </tbody>
        </table>
        {!pages && <p className="absolute inset-0 grid place-items-center" role="status">No accounts match these filters.</p>}
      </div>
      <p role="status" className="sr-only">
        {pages > 0 && `${filtered.length} accounts, page ${page} of ${pages}`}
      </p>
      {pages > 0 ? (
        <nav className="loan-pages" aria-label="Account pages">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map(number => (
            <button key={number} aria-current={page === number ? "page" : undefined}
              onClick={() => setPage(number)}>{number}</button>
          ))}
          <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      ) : <div aria-hidden="true" className="h-9" />}
      <dialog ref={dialog} aria-label="Export accounts" className="m-auto w-96 max-w-[90vw] rounded-2xl bg-field p-6 text-white backdrop:bg-black/70">
        <h3 className="mb-4 text-lg font-semibold">Export filtered accounts</h3>
        <div className="grid gap-3">
          <button onClick={exportAccounts}>Download CSV</button>
          <button onClick={() => { dialog.current?.close(); window.print(); }}>Print / Save as PDF</button>
        </div>
        <button className="mt-5" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </section>
    {edit && <AccountDrawer account={edit} close={()=>open(null)} save={a=>{
      setLedger(prev=>edit.name?prev.map(x=>x.id===a.id?a:x):[...prev,a]);
      open(null); setPage(1); search(""); filter("All types"); select("All statuses");
    }}/>}
  </section>;
}

function AccountDrawer({account,close,save}:{account:Account;close:()=>void;save:(a:Account)=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const {ledger,journal}=useRegister();
  const firstMovement=journal.filter(p=>p.status==="Confirmed"&&(p.account===account.id||p.destination===account.id)).map(p=>p.date).sort()[0];
  const [kind,setKind]=useState(account.kind);
  const [error,setError]=useState("");
  useEffect(()=>{ref.current?.showModal()},[]);
  return <dialog ref={ref} className="payment-drawer" aria-labelledby="account-title" onClose={close}>
    <DrawerHeader id="account-title" title={account.name?"Edit Account":"New Account"} onClose={close}/>
    <form className="mt-5 grid gap-5 sm:grid-cols-2" onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      const name=String(data.get("name")).trim();
      if(!name||ledger.some(a=>a.id!==account.id&&a.name.toLowerCase()===name.toLowerCase()))return setError("Enter a unique account name.");
      const opening=Math.round(Number(data.get("balance"))*100);
      if(!Number.isSafeInteger(opening+account.movement)||!Number.isSafeInteger(opening))return setError("Balance is too large.");
      save({...account,name,kind,opening,openingOn:String(data.get("date")),active:data.has("active")});
    }}>
      <p className="col-span-full text-sm text-muted">Account ID · {account.id}</p>
      <InputField label="Name" name="name" required defaultValue={account.name}/>
      <div className="grid content-start gap-2">Type<Dropdown label="Type" value={kind} options={choices(accountTypes)} onChange={setKind}/></div>
      <InputField label="Opening Date" name="date" type="date" required defaultValue={account.openingOn} max={firstMovement}/>
      <InputField label="Opening Balance (LKR)" name="balance" type="number" step="0.01" required defaultValue={account.opening/100}/>
      <label className="col-span-full flex min-h-11 items-center gap-3"><input className="size-4 accent-white" type="checkbox" name="active" defaultChecked={account.active}/> Active</label>
      {error&&<p role="alert" className="col-span-full text-red-300">{error}</p>}
      <div className="col-span-full flex flex-wrap justify-end gap-3">
        <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-full bg-field px-6 hover:bg-white/15">Cancel</button>
        <button className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-black hover:bg-neutral-200">{account.name?"Save Changes":"Create Account"}</button>
      </div>
    </form>
  </dialog>;
}
