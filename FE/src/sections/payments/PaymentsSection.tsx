import { useRegister } from "../../context/register";
import { signed, type Entry } from "../../data/journal";
import { useState } from "react";
import { Link } from "react-router";
import { useToast } from "../../context/useToast";
import { months, paymentSeries, type Payment } from "../../data/payments";
import PaymentDocument from "../../components/payments/PaymentDocument";
import type { Period } from "../../data/dashboard";
import Dropdown from "../../components/Dropdown";
import CashFlowCard from "../../components/dashboard/CashFlowCard";
import DueCard from "../../components/payments/DueCard";
import PaymentTable from "../../components/payments/PaymentTable";
import PaymentQueue from "../../components/payments/PaymentQueue";
import PaymentDrawer from "../../components/payments/PaymentDrawer";
import "./payments.css";



export default function PaymentsSection() {
  const [month, setMonth] = useState(months[0].value);
  const {journal,setJournal,ledger,assets,people,contracts}=useRegister();
  const records:Payment[]=journal.map(p=>{
    const contract=contracts.find(a=>a.key===p.agreementId);
    const asset=assets.find(a=>a.id===p.assetId);
    return {...p,amount:signed(p)/100,
      name:people.find(person=>person.partyId===contract?.partyId)?.name??asset?.name??(p.category||p.kind),
      code:contract?.code??asset?.code??"",accountName:ledger.find(a=>a.id===p.account)?.name??"",
      destinationName:ledger.find(a=>a.id===p.destination)?.name??"",
      original:journal.find(r=>r.id===p.reversalOf)?.receiptNo??"",
      allocation:p.sequence?{interest:p.interest/100,fees:p.fees/100}:undefined};
  });
  const [id,setId]=useState("");
  const [editing,setEditing]=useState<{initial?:Entry;reverse?:Entry}|null>(null);
  const toast = useToast();
  const rows = records.filter(row => row.date.startsWith(month));

  const selected = rows.find(row => row.id === id);
  const getSeries = (period: Period) => paymentSeries(records, month, period);


  function save(updated:Entry){
    setJournal(prev=>[updated,...prev.filter(p=>p.id!==updated.id)]);
    setMonth(updated.date.slice(0,7));
    setEditing(null);
    toast("success","Saved "+updated.receiptNo);
  }

  return (
    <section className="payments mx-auto max-w-[110rem]">
      <div className="payment-controls mb-5">
        <div className="flex justify-center gap-4 py-3">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Payments</strong>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Dropdown label="Payment month" value={month} options={months} onChange={setMonth} />
          <button className="cursor-pointer rounded-full bg-white px-4 py-2 text-black disabled:opacity-50"
            onClick={()=>setEditing({})}>+ New Payment</button>
        </div>
      </div>
      <div className="payment-grid">
        <div className="payment-stats">
          <CashFlowCard kind="paid" getSeries={getSeries} />
          <CashFlowCard kind="expense" getSeries={getSeries} />
          <DueCard month={month} records={records} />
        </div>
        <PaymentQueue key={"queue" + month} rows={rows} onView={p=>setEditing({initial:p})} />
        <PaymentTable key={month} rows={rows} onView={row => setId(row.id)} />
      </div>
      {editing && (
        <PaymentDrawer {...editing} onSave={save} onClose={() => setEditing(null)} />
      )}
      {selected && <PaymentDocument payment={selected}
        edit={selected.status==="Pending"?()=>{setId("");setEditing({initial:selected})}:undefined}
        reverse={selected.status==="Confirmed"&&!selected.reversalOf&&!journal.some(p=>p.reversalOf===selected.id)?()=>{setId("");setEditing({reverse:journal.find(p=>p.id===selected.id)})}:undefined}
        onClose={() => setId("")} />}
    </section>
  );
}
