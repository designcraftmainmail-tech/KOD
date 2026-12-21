import { useEffect, useRef, useState } from "react";
import Dropdown from "../components/Dropdown";
import DrawerHeader from "../components/DrawerHeader";
import InputField from "../components/InputField";
import { useRegister } from "../context/register";
import { accountTypes, cash, choices, type Account } from "../data/register";
import "../sections/dashboard/dashboard.css";
import "../sections/payments/payments.css";

export default function AccountsPage(){
  const {ledger,setLedger}=useRegister();
  const [query,search]=useState("");
  const [kind,filter]=useState("All types");
  const [status,select]=useState("All statuses");
  const [edit,open]=useState<Account|null>(null);
  const visible=ledger.filter(a=>(kind==="All types"||kind===a.kind)
    && (status==="All statuses"||a.active===(status==="Active"))
    && (a.id+" "+a.name).toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="mx-auto max-w-7xl py-5">
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <h2 className="mr-auto text-2xl">Accounts</h2>
      <button className="cursor-pointer rounded-full bg-white px-5 py-3 text-black" onClick={()=>open({
        id:Math.max(0,...ledger.map(a=>a.id))+1,name:"",kind:"Cash",openingOn:"",opening:0,movement:0,active:true
      })}>+ New Account</button>
    </div>
    <div className="dash-panel min-w-0 p-4">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <InputField type="search" label="Search accounts" hideLabel placeholder="Search name or ID" value={query} onChange={e=>search(e.target.value)} />
        <Dropdown label="Account type" value={kind} options={choices(["All types",...accountTypes])} onChange={filter}/>
        <Dropdown label="Account status" value={status} options={choices(["All statuses","Active","Inactive"])} onChange={select}/>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-sm tabular-nums [&_td]:px-3 [&_th]:p-3">
          <thead className="text-muted"><tr>{["Account ID","Name","Type","Opening Date","Opening Balance","Current Balance","Status","Actions"].map((h,i)=><th className={i===4||i===5?"text-right":""} key={h}>{h}</th>)}</tr></thead>
          <tbody>{visible.map(a=><tr key={a.id} className="border-t border-white/10">
            <td>{a.id}</td><td>{a.name}</td><td>{a.kind}</td><td>{a.openingOn}</td>
            <td className="text-right">{cash(a.opening)}</td><td className="text-right">{cash(a.opening+a.movement)}</td>
            <td className={a.active?"text-emerald-300":"text-muted"}>{a.active?"Active":"Inactive"}</td>
            <td><button aria-label={"Edit "+a.name} className="min-h-12 cursor-pointer text-sky-200" onClick={()=>open(a)}>Edit</button></td>
          </tr>)}</tbody>
        </table>
        {!visible.length && <p className="p-5 text-center">No matching accounts</p>}
      </div>
      <p className="mt-4 text-xs text-muted">LKR · Opening balance plus confirmed sample movements through 19 Dec 2026</p>
    </div>
    {edit && <AccountDrawer account={edit} close={()=>open(null)} save={a=>{
      setLedger(prev=>edit.name?prev.map(x=>x.id===a.id?a:x):[...prev,a]);
      open(null); search(""); filter("All types"); select("All statuses");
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
    <form className="mt-5 grid gap-5" onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      const name=String(data.get("name")).trim();
      if(!name||ledger.some(a=>a.id!==account.id&&a.name.toLowerCase()===name.toLowerCase()))return setError("Enter a unique account name.");
      const opening=Math.round(Number(data.get("balance"))*100);
      if(!Number.isSafeInteger(opening+account.movement)||!Number.isSafeInteger(opening))return setError("Balance is too large.");
      save({...account,name,kind,opening,openingOn:String(data.get("date")),active:data.has("active")});
    }}>
      <p>Account ID · {account.id}</p>
      <InputField label="Name" name="name" required defaultValue={account.name}/>
      <div>Type<Dropdown label="Type" value={kind} options={choices(accountTypes)} onChange={setKind}/></div>
      <InputField label="Opening Date" name="date" type="date" required defaultValue={account.openingOn} max={firstMovement}/>
      <InputField label="Opening Balance (LKR)" name="balance" type="number" step="0.01" required defaultValue={account.opening/100}/>
      <label><input type="checkbox" name="active" defaultChecked={account.active}/> Active</label>
      {error&&<p role="alert" className="text-red-300">{error}</p>}
      <button className="cursor-pointer rounded-full bg-white p-3 text-black">{account.name?"Save Changes":"Create Account"}</button>
    </form>
  </dialog>;
}
