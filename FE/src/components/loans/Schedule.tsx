import { cash, total, asOf, type Agreement } from "../../data/register";
import { useRegister } from "../../context/register";

export default function Schedule({agreement:a}:{agreement:Agreement}){
  const {contracts}=useRegister();
  return <section className="my-4 space-y-2 text-left text-sm">
    <h3 className="text-lg">{a.code} · {a.product}</h3>
    <p>{a.kind} · {a.method} {a.rateType} · {contracts.find(c=>c.key===a.funding)?.code ?? "Own funds"}</p>
    <p>Principal LKR {cash(a.principal)} · {a.months} months</p>
    {a.openingOn && <p>Opening {a.openingOn} · LKR {cash(a.opening)}</p>}
    <p className="wrap-anywhere">{a.notes}</p>
    <h4>Installment schedule · LKR</h4>
    <div className="overflow-x-auto rounded-xl bg-black/30">
      <table className="w-full whitespace-nowrap text-right tabular-nums [&_td]:p-2 [&_th]:p-2">
        <thead className="text-muted"><tr>{["No.","Due Date","Principal","Interest","Fee","Total Due","Paid","Remaining","Status"].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{a.dues.map(d=>{
          const remaining=total(d)-d.paid;
          return <tr className="border-t border-white/10" key={d.sequence}>
            <td>{d.sequence}</td><td>{d.date}</td><td>{cash(d.principal)}</td><td>{cash(d.interest)}</td><td>{cash(d.fee)}</td>
            <td>{cash(total(d))}</td><td>{cash(d.paid)}</td><td>{cash(remaining)}</td>
            <td>{!remaining?"Paid":d.date<asOf?(d.paid?"Partial · overdue":"Overdue"):d.paid?"Partial":"Upcoming"}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </section>;
}
