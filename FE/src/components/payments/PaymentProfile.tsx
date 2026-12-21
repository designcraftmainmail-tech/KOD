import { displayDate, type Payment } from "../../data/payments";

export default function PaymentProfile({ row, queue = false }: { row: Pick<Payment, "name" | "id" | "amount" | "category" | "date"> & Partial<Pick<Payment,"receiptNo"|"code">>; queue?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-left">
      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${row.amount > 0 ? "bg-teal-900" : "bg-indigo-900"}`}>
        {row.name.split(" ").map(part => part[0]).join("")}
      </span>
      <div>
        <strong className="font-medium">{row.name}</strong>
        <small className="mt-1 block text-neutral-300">{queue ? (row.receiptNo??row.id) + " · " + displayDate(row.date) : row.code||row.category}</small>
      </div>
    </div>
  );
}
