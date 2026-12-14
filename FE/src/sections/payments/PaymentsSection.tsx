import { useState } from "react";
import { Link } from "react-router";
import { useToast } from "../../context/useToast";
import { months, paymentSeries, samplePayments, type Payment } from "../../data/payments";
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
  const [records, setRecords] = useState(samplePayments);
  const [id, setId] = useState("");
  const [editing, setEditing] = useState<Payment | null>(null);
  const toast = useToast();
  const rows = records.filter(row => row.date.startsWith(month));
  const pending = rows.filter(row => row.status === "Pending");
  const selected = rows.find(row => row.id === id);
  const getSeries = (period: Period) => paymentSeries(records, month, period);


  function save(updated: Payment) {
    setRecords(previous => previous.map(row => row.id === updated.id ? updated : row));
    setMonth(updated.date.slice(0, 7));
    toast("success", "Demo payment saved for " + updated.id);
  }

  return (
    <section className="payments mx-auto max-w-[110rem]">
      <div className="payment-controls mb-5">
        <div className="flex justify-center gap-4 py-3">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Payments</strong>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Dropdown label="Payment month" value={month} options={months.slice(0, 12)} onChange={setMonth} />
          <button className="cursor-pointer rounded-full bg-white px-4 py-2 text-black disabled:opacity-50"
            disabled={!pending.length} onClick={() => setEditing(pending.find(row => row.category === "Loan Payment") ?? pending[0])}>+ Record Payments</button>
        </div>
      </div>
      <div className="payment-grid">
        <div className="payment-stats">
          <CashFlowCard kind="paid" getSeries={getSeries} />
          <CashFlowCard kind="expense" getSeries={getSeries} />
          <DueCard month={month} records={records} />
        </div>
        <PaymentQueue key={"queue" + month} rows={rows} onView={setEditing} />
        <PaymentTable key={month} rows={rows} onView={row => setId(row.id)} />
      </div>
      {editing && (
        <PaymentDrawer initial={editing} pending={pending} onSave={save} onClose={() => setEditing(null)} />
      )}
      {selected && <PaymentDocument payment={selected} onClose={() => setId("")} />}
    </section>
  );
}
