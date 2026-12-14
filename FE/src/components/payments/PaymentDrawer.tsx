import { useEffect, useRef, useState } from "react";
import { displayDate, months, type Payment } from "../../data/payments";
import Dropdown from "../Dropdown";
import InputField from "../InputField";
import DrawerHeader from "../DrawerHeader";
import DatePicker from "../DatePicker";

const types = [
  { value: "Loan Payment", label: "Loan Repayment" },
  { value: "Sponsor Payout", label: "Sponsor Funding Repayment" },
  { value: "Operating Expense", label: "Operating Expense" },
] as const;

const methods = [
  { value: "Bank transfer", label: "Bank Transfer" },
  { value: "Cash", label: "Cash" },
] as const;
const statuses = [
  { value: "Completed", label: "Completed" },
  { value: "Pending", label: "Pending" },
  { value: "Rejected", label: "Rejected" },
] as const;
const format = (value: number) => value.toLocaleString("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

type Props = {
  initial: Payment;
  pending: Payment[];
  onSave: (payment: Payment) => void;
  onClose: () => void;
};

export default function PaymentDrawer({ initial, pending, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const receiptInput = useRef<HTMLInputElement>(null);
  const [row, setRow] = useState(initial);
  const [category, setCategory] = useState(initial.category);
  const [method, setMethod] = useState(row.method);
  const [status, setStatus] = useState<Payment["status"]>("Completed");
  const [receipt, setReceipt] = useState(row.receipt);
  const [error, setError] = useState("");
  const borrower = category === "Loan Payment";
  const expense = category === "Operating Expense";
  const profile = expense ? "Operating Expense" : borrower ? "Borrower and Loan" : "Sponsor and Loan";
  const options = pending.filter(item => item.category === category);
  const summary = row.agreement ? [
    ["Loan Type", borrower ? "Personal" : "Sponsor"],
    ["Total Amount", format(row.agreement.total)],
    ["Next Due", displayDate(row.agreement.due)],
    ["Installment", format(row.agreement.installment)],
    ["Settlement Amount", format(row.agreement.balance)],
  ] : [];
  const maxAmount = expense ? undefined : row.agreement?.balance;
  const available = options.length > 0;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function choose(next?: Payment) {
    if (!next) return;
    setRow(next);
    setMethod(next.method);
    setReceipt(next.receipt);
    setError("");
  }

  return (
    <dialog ref={dialog} className="payment-drawer" aria-labelledby="payment-heading" onClose={onClose}>
      <form className="flex min-h-full flex-col gap-5" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const amount = Number(data.get("amount"));
        const date = String(data.get("date"));
        if (category !== row.category || error || !Number.isFinite(amount) || amount <= 0 || (maxAmount !== undefined && amount > maxAmount)) return;
        const allocation = status === "Completed" && !expense
          ? { interest: Math.min(500, amount), fees: 0 } : undefined;
        onSave({ ...row, date, amount: borrower ? amount : -amount, method, receipt, status, allocation });
        dialog.current?.close();
      }}>
        <DrawerHeader id="payment-heading" title="Payment Details" onClose={() => dialog.current?.close()} />
        <div className="grid items-end gap-4 sm:grid-cols-[1.25fr_1fr] sm:gap-8">
          <div>
            <h3>Payment Type</h3>
            <Dropdown label="Payment type" options={types} value={category}
              onChange={value => {
                setCategory(value);
                choose(pending.find(item => item.category === value));
              }} />
          </div>
          <DatePicker key={row.id} label="Payment date" name="date"
            min={months[11].value + "-01"} max={months[0].value + "-31"} defaultValue={row.date} />
        </div>
        {!available ? (
          <p role="status">No pending records for this payment type this month.</p>
        ) : <>
        <div>
          <h3>{profile}</h3>
          <Dropdown label={profile} options={options.map(item => ({ value: item.id, label: item.name + " – " + item.id }))}
            value={row.id} onChange={id => choose(options.find(item => item.id === id))} />
        </div>
        {!expense && <dl className="grid grid-cols-2 gap-4 rounded-xl bg-white p-4 text-neutral-900 sm:flex sm:justify-between">
          {summary.map(([label, value], index) => (
            <div key={label}>
              <dt className="mb-2 text-xs text-sky-800">{label}</dt>
              <dd>{value}{index !== 0 && index !== 2 && <small className="ml-1 text-[.6rem]">LKR</small>}</dd>
            </div>
          ))}
        </dl>}
        <h2 className="text-xl font-light">{expense ? "Expense Details" : "Amount and Settlement Details"}</h2>
        <div className="grid items-end gap-4 sm:grid-cols-[1.7fr_1fr] sm:gap-8">
          <div>
            <h3>Payment Method</h3>
            <Dropdown label="Payment method" options={methods} value={method} onChange={setMethod} />
          </div>
          <div className="relative">
            <InputField key={row.id} label="Payment amount in LKR" hideLabel type="number" required
              name="amount" inputMode="decimal" min="0.01" max={maxAmount} step="0.01"
              defaultValue={Math.abs(row.amount).toFixed(2)} />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs">LKR</span>
          </div>
        </div>
        <div>
          <h3>Upload Receipt</h3>
          <div className="flex items-center gap-3">
            <input key={row.id} ref={receiptInput} type="file" hidden accept="image/jpeg,application/pdf"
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
        <div className="drawer-status" data-status={status}>
          <h3>Status</h3>
          <Dropdown label="Payment status" options={statuses} value={status} onChange={setStatus} />
        </div>
        </>}
        <p className="text-xs text-muted">Demo only. Payments and receipts reset when you leave this page.</p>
        <div className="mt-auto flex justify-end gap-3">
          <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 cursor-pointer rounded-full bg-field px-7">Cancel</button>
          <button type="submit" disabled={!!error || !available} className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-black disabled:opacity-50">Save Payment</button>
        </div>
      </form>
    </dialog>
  );
}
