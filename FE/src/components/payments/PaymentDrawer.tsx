import { useEffect, useRef, useState } from "react";
import { useRegister } from "../../context/register";
import { asOf, choices, cash } from "../../data/register";
import { methods, statuses, types, remaining, validateEntry, type Entry } from "../../data/journal";
import DrawerHeader from "../DrawerHeader";
import InputField from "../InputField";
import Dropdown from "../Dropdown";

type Props={initial?:Entry; reverse?:Entry; agreement?:number; onClose:()=>void; onSave:(row:Entry)=>void};
export default function PaymentDrawer({initial,reverse,agreement,onClose,onSave}:Props){
  const {journal,contracts,assets,ledger,people}=useRegister();
  const dialog=useRef<HTMLDialogElement>(null);
  const receiptInput=useRef<HTMLInputElement>(null);
  const [receipt,setReceipt]=useState(initial?.receipt);
  const [error,setError]=useState("");
  const [issue,fail]=useState("");
  const [kind,setKind]=useState<Entry["kind"]>(initial?.kind??(agreement?"Payout":"Repay"));
  const [method,setMethod]=useState<Entry["method"]>(initial?.method??"Cash");
  const [status,setStatus]=useState<Entry["status"]>(initial?.status??"Pending");
  const [account,setAccount]=useState(String(initial?.account??""));
  const [destination,setDestination]=useState(String(initial?.destination||""));
  const [contract,setContract]=useState(String(agreement??initial?.agreementId??""));
  const [sequence,setSequence]=useState(String(initial?.sequence??""));
  const [assetId,setAsset]=useState(initial?.assetId??"");
  const [amount,setAmount]=useState<string>();
  const [interest,setInterest]=useState<string>();
  const [fee,setFee]=useState<string>();
  const accounts=ledger.filter(a=>a.active).map(a=>({value:String(a.id),label:a.name}));
  const source=account||accounts[0]?.value||"";
  const targets=accounts.filter(a=>a.value!==source);
  const target=destination||targets[0]?.value||"";
  const allocate=kind==="Repay"||kind==="Payout";
  const linked=allocate||kind==="Disburse"||kind==="Fund";
  const asset=kind.startsWith("Asset");
  const general=kind==="Income"||kind==="Expense";
  const debts=kind==="Payout"||kind==="Fund";
  const agreements=contracts.filter(a=>debts===(a.kind==="Sponsor"||a.kind==="Borrowing"));
  const selected=agreements.find(a=>String(a.key)===contract)??agreements[0];
  const dues=selected?.dues.filter(d=>{
    const r=remaining(journal,d);
    return r.principal+r.interest+r.fee>0||initial?.agreementId===selected.key&&initial.sequence===d.sequence;
  })??[];
  const due=dues.find(d=>String(d.sequence)===sequence)??dues[0];
  const left=allocate&&due?remaining(journal,due):undefined;
  const same=initial?.kind===kind && (!linked||initial.agreementId===selected?.key && (!allocate||initial.sequence===due?.sequence));
  const gross=amount??(same?String(initial.cents/100):left?String((left.principal+left.interest+left.fee)/100):"");
  const int=interest??String((same?initial.interest:left?.interest??0)/100);
  const fees=fee??String((same?initial.fees:left?.fee??0)/100);
  function reset(){setSequence("");setAmount(undefined);setInterest(undefined);setFee(undefined);fail("")}
  useEffect(()=>{dialog.current?.showModal()},[]);
  return <dialog ref={dialog} className="payment-drawer" aria-labelledby="payment-heading" onClose={onClose}>
    <form className="grid gap-5" onSubmit={e=>{
      e.preventDefault();
      const data=new FormData(e.currentTarget);
      const field=(key:string)=>String(data.get(key)??"").trim();
      const cents=(v:string)=>Math.round(Number(v)*100);
      const now=new Date().toISOString();
      const row:Entry={
        ...(reverse??{kind,method,account:Number(source),destination:kind==="Transfer"?Number(target):0,
          agreementId:linked?selected?.key??0:0,sequence:allocate?due?.sequence??0:0,assetId:asset?assetId||assets[0]?.id:"",
          category:general?field("category"):"",reference:field("reference"),cents:cents(gross),
          interest:allocate?cents(int):0,fees:allocate?cents(fees):0}),
        id:initial?.id??crypto.randomUUID(),receiptNo:field("receiptNo"),date:field("date"),
        status:reverse?"Confirmed":status,memo:field("memo"),reversalOf:reverse?.id??"",
        recordedBy:initial?.recordedBy??"Local entry",confirmedBy:reverse||status==="Confirmed"?"Local entry":"",
        createdAt:initial?.createdAt??now,receipt,
      };
      const accountIds=[row.account,...(row.kind==="Transfer"?[row.destination]:[])];
      if(accountIds.some(id=>!ledger.some(a=>a.id===id&&a.active&&a.openingOn<=row.date)))return fail("Choose active accounts open on this date.");
      if(!reverse&&((linked&&!selected)||(asset&&!row.assetId)||(general&&!row.category)))return fail("Complete the required references.");
      const problem=validateEntry(row,journal,selected);
      if(problem)return fail(problem);
      if(error)return;
      onSave(row);
    }}>
      <DrawerHeader id="payment-heading" title={reverse?"Reverse Payment":initial?"Edit Payment":"New Payment"} onClose={onClose}/>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField label="Receipt number" name="receiptNo" required defaultValue={initial?.receiptNo??"RC-"+String(journal.length+1).padStart(3,"0")}/>
        <InputField label="Payment date" name="date" type="date" required min="2024-01-01" max={asOf} defaultValue={initial?.date??asOf}/>
        {reverse?<p className="col-span-full">Reverse {reverse.receiptNo} in full · LKR {cash(reverse.cents)}</p>:<>
          <div>Transaction Type<Dropdown label="Transaction type" options={choices(types)} value={kind} onChange={v=>{setKind(v);setContract("");reset()}}/></div>
          <div>Account<Dropdown label="Account" options={accounts} value={source} onChange={v=>{setAccount(v);setDestination("")}}/></div>
          {kind==="Transfer"&&<div>Destination<Dropdown label="Destination" options={targets} value={target} onChange={setDestination}/></div>}
          {general&&<InputField label="Category" name="category" required defaultValue={initial?.category} placeholder={kind==="Expense"?"Rent, Utilities…":"Service fees, Commission…"}/>}
          {asset&&<div>Asset<Dropdown label="Asset" value={assetId||assets[0]?.id||""} options={assets.map(a=>({value:a.id,label:a.code+" · "+a.name}))} onChange={setAsset}/></div>}
          {linked&&<div>Agreement<Dropdown label="Agreement" value={String(selected?.key??"")} options={agreements.map(a=>({value:String(a.key),label:a.code+" · "+people.find(p=>p.partyId===a.partyId)?.name}))} onChange={v=>{setContract(v);reset()}}/></div>}
          {!accounts.length && <p className="col-span-full text-sm text-muted">Add an active account to record a payment.</p>}
          {linked&&!selected && <p className="col-span-full text-sm text-muted">No matching agreements.</p>}
          {asset&&!assets.length && <p className="col-span-full text-sm text-muted">No assets available.</p>}
          {kind==="Transfer"&&!targets.length && <p className="col-span-full text-sm text-muted">A transfer requires two active accounts.</p>}
          {linked&&selected&&<p className="col-span-full text-sm text-muted">
            {selected.product} · Principal LKR {cash(selected.principal)} · Scheduled principal remaining LKR {cash(selected.dues.reduce((sum,d)=>sum+remaining(journal,d).principal,0))}
          </p>}
          {allocate&&<div>Installment{due?<Dropdown label="Installment" value={String(due.sequence)} options={dues.map(d=>({value:String(d.sequence),label:"#"+d.sequence+" · "+d.date}))} onChange={v=>{reset();setSequence(v)}}/>:<p>No open installment</p>}</div>}
          <InputField label="Amount (LKR)" type="number" step="0.01" min="0.01" required value={gross} onChange={e=>setAmount(e.target.value)}/>
          {left&&<>
            <InputField label="Interest" type="number" min="0" step="0.01" required value={int} onChange={e=>setInterest(e.target.value)}/>
            <InputField label="Fee" type="number" min="0" step="0.01" required value={fees} onChange={e=>setFee(e.target.value)}/>
            <p>Principal · {cash(Math.round((Number(gross)-Number(int)-Number(fees))*100))}</p>
            <p className="col-span-full text-sm text-muted">Outstanding principal {cash(left.principal)} · Interest {cash(left.interest)} · Fees {cash(left.fee)}</p>
          </>}
          <div>Payment Method<Dropdown label="Method" options={choices(methods)} value={method} onChange={setMethod}/></div>
          <InputField label="Reference" name="reference" required={method!=="Cash"} defaultValue={initial?.reference}/>
          <div>Status<Dropdown label="Status" options={choices(statuses)} value={status} onChange={setStatus}/></div>
        </>}
      </div>
      <InputField label={reverse?"Reversal reason":"Memo (optional)"} name="memo" required={!!reverse} defaultValue={initial?.memo}/>
        <div>
          <h3>Upload Receipt</h3>
          <div className="flex items-center gap-3">
            <input key={initial?.id} ref={receiptInput} type="file" hidden accept="image/jpeg,application/pdf"
              onChange={event => {
                const file = event.target.files?.[0];
                if (!file) return;
                const valid = ["image/jpeg", "application/pdf"].includes(file.type) && file.size <= 5_000_000;
                setError(valid ? "" : "Choose a JPG or PDF up to 5 MB.");
                if (valid) setReceipt(file);
                else event.target.value = "";
              }} />
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-xl text-black" aria-hidden="true">↥</span>
            <span className="min-w-0 text-xs">
              <span className="block truncate">{receipt?.name ?? "Upload Document"}</span>
              <span className="block text-muted">JPG or PDF, up to 5 MB</span>
            </span>
            <button type="button" className="ml-auto min-h-11 shrink-0 cursor-pointer rounded-full bg-white px-4 text-sm font-medium text-black hover:bg-neutral-200"
              onClick={() => receiptInput.current?.click()}>
              Choose file
            </button>
          </div>
          {error && <p role="alert" className="text-red-300">{error}</p>}
          {(receipt || error) && <button type="button" className="mt-2 cursor-pointer underline" onClick={() => {
            if (receiptInput.current) receiptInput.current.value = "";
            setReceipt(undefined);
            setError("");
          }}>Clear receipt</button>}
        </div>

      {issue&&<p role="alert" className="text-red-300">{issue}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" className="dash-chip" onClick={onClose}>Cancel</button>
        <button disabled={!!error} className="min-h-11 rounded-full bg-white px-6 text-black disabled:opacity-50">{reverse?"Confirm reversal":"Save Payment"}</button>
      </div>
    </form>
  </dialog>;
}
