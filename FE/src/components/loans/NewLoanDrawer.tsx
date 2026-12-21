import { useRegister } from "../../context/register";
import { matches, type Person } from "../../data/borrowers";
import { choices, kinds, partyFor, products, project, type Agreement, type Due, type Kind } from "../../data/register";
import { useEffect, useRef, useState } from "react";
import { money, type Loan, type Profile } from "../../data/loans";
import type { FundingTerms } from "../../data/payments";
import Dropdown from "../Dropdown";
import InputField from "../InputField";
import DrawerHeader from "../DrawerHeader";
import DatePicker from "../DatePicker";
import { LoanTermsFields } from "../payments/FundingFields";

const methods = [
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "Cash", label: "Cash" },
];
const format = (date: Date) => date.toLocaleDateString("en-US", { dateStyle: "medium" });

type Props = {
  sequence: number;
  month: string;
  initialProfile: Profile;
  onAdd: (loan: Loan, profile: Profile) => void;
  onClose: () => void;
};

export default function NewLoanDrawer({ sequence, month, initialProfile, onAdd, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const {people,setPeople,contracts,setContracts}=useRegister();
  const [kind,setKind]=useState<Kind>(initialProfile==="Sponsor"?"Sponsor":"Loan");
  const [product,setProduct]=useState("");
  const [funding,setFunding]=useState("0");
  const [calc,setCalc]=useState<Agreement["method"]>("Flat");
  const [count,setCount]=useState(1);
  const [error,setError]=useState("");
  const profile=partyFor[kind];
  const [contactId, setContactId] = useState("");
  const [adding, setAdding] = useState(false);
  const [mobile, setMobile] = useState("");
  const [sms, setSms] = useState(false);
  const [method, setMethod] = useState("Bank Transfer");
  const [terms, setTerms] = useState<FundingTerms>({
    total: 120000, interest: 12, basis: "Year", rate: "Fixed Rate", period: 3, unit: "Month",
  });
  const [amount, setAmount] = useState<string | null>(null);
  const sponsor = kind==="Sponsor" || kind==="Borrowing";
  const contacts=people.filter(p=>matches(p.role,profile)&&!p.blocked);
  const selected=contacts.find(p=>p.id===contactId)??contacts[0];
  const phone=adding?mobile:selected?.phone??"";
  const number = phone.replace(/[\s()-]/g, "");
  const validPhone = /^\+?[0-9]{7,15}$/.test(number);
  const lastDay = month==="2026-12"?19:new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
  useEffect(() => { dialog.current?.showModal(); }, []);

  function close() {
    dialog.current?.close();
  }

  function resetContact() {
    setContactId("");
    setSms(false);
    setMobile("");
  }

  return (
    <dialog ref={dialog} className="payment-drawer new-loan" aria-labelledby="loan-drawer-heading" onClose={onClose}>
      <form className="flex min-h-full flex-col gap-6" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const principal = terms.total;
        const months = terms.period * (terms.unit === "Year" ? 12 : 1);
        const issueDate = new Date(String(data.get("issue")) + "T00:00:00");
        const value=(key:string)=>String(data.get(key)??"").trim();
        const cents=(key:string)=>Math.round(Number(value(key))*100);
        const opening=cents("opening");
        const start=value("issue");
        const openingOn=value("openingOn");
        const base=opening||Math.round(principal*100);
        const bp=Math.round(terms.interest*100);
        if(calc!=="Manual" && Math.abs(terms.interest*100-bp)>0.000001)return setError("Use at most two decimal places for the interest rate.");
        if(!Number.isSafeInteger(base)||!Number.isSafeInteger(months)||months<1) return setError("Check principal and term.");
        if((opening&&!openingOn)||(openingOn&&openingOn<start)) return setError("Select an opening date on or after the start.");
        const id=({Loan:"LN",Sponsor:"SP",Investment:"IN",Borrowing:"BK",Lease:"LS"})[kind]+"-"+String(sequence).padStart(3,"0");
        const dues:Due[]=[];
        const manual=calc==="Manual";
        const first=value("first");
        if(!manual && (base%months || !Number.isSafeInteger(base*bp)))return setError("Use Manual to specify exact principal and interest to the cent.");
        if(!manual && months>1200)return setError("Use Manual for schedules longer than 1,200 monthly rows.");
        let balance=base;
        for(let i=0;i<(manual?count:months);i++){
          const date=new Date(first+"T00:00:00Z");
          if(!manual){
            const day=date.getUTCDate();
            date.setUTCMonth(date.getUTCMonth()+i+1,0);
            date.setUTCDate(Math.min(day,date.getUTCDate()));
          }
          const due=manual?value("date"+i):date.toISOString().slice(0,10);
          const principalDue=manual?cents("principal"+i):base/months;
          const interest=manual?cents("interest"+i):(calc==="Flat"?base:balance)*bp/(terms.basis==="Year"?120000:10000);
          const fee=cents(manual?"fee"+i:"fee");
          if(!Number.isSafeInteger(interest))return setError("Interest needs fractional cents. Enter the agreed amounts using Manual.");
          if(due<(dues[i-1]?.date??(openingOn||start))||!Number.isSafeInteger(principalDue+interest+fee)||principalDue+interest+fee<=0)
            return setError("Enter ordered due dates and a positive total for each installment.");
          dues.push({agreementId:sequence,sequence:i+1,date:due,principal:principalDue,interest,fee,paid:0,principalPaid:0});
          balance-=principalDue;
        }
        if(balance!==0)return setError("Scheduled principal must equal the opening balance or new principal.");
        const partyId=Math.max(...people.map(p=>p.partyId),0)+1;
        const person:Person=adding?{partyId,id:"P-"+String(partyId).padStart(3,"0"),role:profile,
          name:value("name"),phone,email:"",nic:"",address:"",birthday:"",blocked:false,loans:[],payments:[],files:[]}:selected;
        if(!person)return setError("Add a compatible party first.");
        const a:Agreement={key:sequence,code:id,partyId:person.partyId,kind,product:product||products[kind][0],
          funding:Number(funding),start,principal:Math.round(principal*100),bp:manual?null:bp,method:calc,
          months,openingOn,opening,notes:value("agreementNotes"),dues,basis:terms.basis,rateType:terms.rate,
          settlement:{method,amount:Number(value("amount")),notes:value("notes")}};
        if(adding)setPeople(prev=>[person,...prev]);
        setContracts(prev=>[a,...prev]);
        const loan=project(a,person);
        const dueDate=loan.dueDate;
        onAdd(loan,sponsor?"Sponsor":"Borrower");
        close();
        if (!sponsor && sms && validPhone) {
          const message = `KOD: Loan ${id} for ${money(principal)} was recorded on ${format(issueDate)}. First instalment due ${format(dueDate)}.`;
          window.location.assign(`sms:${number}?body=${encodeURIComponent(message)}`);
        }
      }}>
        <DrawerHeader id="loan-drawer-heading" title="New Agreement" onClose={close} />
        <div className="grid items-end gap-4 sm:grid-cols-[1.25fr_1fr] sm:gap-8">
          <div>
            <h3>Agreement Type</h3>
            <Dropdown label="Agreement type" options={choices(kinds)} value={kind} onChange={value=>{
              setKind(value);setProduct("");setFunding("0");setAdding(false);resetContact();
            }}/>
          </div>
          <DatePicker label="Issue date" name="issue" min="1900-01-01" max={month + "-" + lastDay} defaultValue={month + "-14"} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <strong>{profile} Details</strong>
            <button type="button" className="cursor-pointer text-xs font-semibold text-sky-200 hover:underline"
              onClick={() => { resetContact(); setAdding(!adding); }}>
              {adding ? "Select existing " + profile : "+ Add New " + profile}
            </button>
          </div>
          {adding ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <InputField label={profile + " name"} name="name" required pattern=".*\S.*" maxLength={60} />
              <InputField label="Mobile number" type="tel" required maxLength={20} value={mobile}
                onChange={event => {
                  const next = event.target.value;
                  event.target.setCustomValidity(/^\+?[0-9]{7,15}$/.test(next.replace(/[\s()-]/g, "")) ? "" : "Enter a valid mobile number.");
                  setMobile(next);
                  setSms(false);
                }} />
            </div>
          ) : (
            !selected?<p>Add a new {profile} to continue.</p>:<Dropdown label={profile} value={selected?.id??""} onChange={id => { setContactId(id); setSms(false); }}
              options={contacts.map(item => ({ value: item.id, label: item.name + " - " + item.id }))} />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>Product<Dropdown label="Product" options={choices(products[kind])} value={product||products[kind][0]} onChange={setProduct}/></div>
          {!sponsor&&<div>Funding Source<Dropdown label="Funding source" value={funding} onChange={setFunding}
            options={[{value:"0",label:"Own funds"},...contracts.filter(a=>a.kind==="Sponsor"||a.kind==="Borrowing").map(a=>({value:String(a.key),label:a.code+" · "+a.product}))]}/></div>}
          <InputField label="Opening Date" name="openingOn" type="date" max={month+"-"+lastDay}/>
          <InputField label="Opening Balance (LKR)" type="number" name="opening" min="0" max={terms.total} step="0.01"/>
          <div>Calculation<Dropdown label="Calculation" options={choices(["Flat","Reducing","Manual"] as const)} value={calc} onChange={setCalc}/></div>
          <InputField label="Agreement Notes" name="agreementNotes"/>
        </div>
        <LoanTermsFields manual={calc==="Manual"} terms={terms} onChange={setTerms} />
        <fieldset className="grid gap-3">
          <legend className="mb-2">Installments · LKR</legend>
          {calc==="Manual"?<>
            {Array.from({length:count},(_,i)=><div key={i} className="grid gap-2 sm:grid-cols-2">
              <InputField label={"Due Date "+(i+1)} name={"date"+i} type="date" required/>
              {["principal","interest","fee"].map(field=><InputField key={field} label={field[0].toUpperCase()+field.slice(1)} type="number" name={field+i} min="0" step="0.01" defaultValue="0" required/>)}
            </div>)}
            <button type="button" className="dash-chip" onClick={()=>setCount(count+1)}>+ Installment</button>
            {count>1&&<button type="button" onClick={()=>setCount(count-1)}>Remove last installment</button>}
          </>:<>
            <p className="text-xs text-muted">Equal monthly principal from the first due date. Use Manual for irregular dates, variable charges or rounding.</p>
            <InputField label="First Due Date" type="date" name="first" required/>
            <InputField label="Fee per installment" type="number" name="fee" step="0.01" min="0" defaultValue="0"/>
          </>}
        </fieldset>
        <h2 className="text-xl font-light">Amount and Settlement Details</h2>
        <div className="grid items-end gap-4 sm:grid-cols-[1.7fr_1fr] sm:gap-8">
          <div>
            <h3>Payment Method</h3>
            <Dropdown label="Payment method" options={methods} value={method} onChange={setMethod} />
          </div>
          <div className="relative">
            <InputField label="Payment amount in LKR" hideLabel type="number" name="amount" required
              min="0.01" max={terms.total} step="0.01" value={amount ?? terms.total.toFixed(2)}
              onChange={event => setAmount(event.target.value)} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs">LKR</span>
          </div>
        </div>
        {sponsor ? (
          <label className="font-semibold">Notes
            <textarea name="notes" rows={5} maxLength={1000} className="mt-3 block w-full resize-y rounded-lg border border-muted p-3 font-normal focus:border-white" />
          </label>
        ) : (
          <div>
            <h3>SMS Alert</h3>
            <label className="flex min-h-11 items-center gap-3 has-disabled:text-muted">
              <input type="checkbox" className="size-4 accent-white" disabled={!validPhone}
                checked={sms} onChange={event => setSms(event.target.checked)} />
              Send message to {phone || "mobile number"}
            </label>
          </div>
        )}
        {error&&<p role="alert" className="text-red-300">{error}</p>}
        <div className="mt-auto flex justify-end gap-3">
          <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-full bg-field px-6">Cancel</button>
          <button type="submit" className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-black">Add Agreement</button>
        </div>
      </form>
    </dialog>
  );
}
