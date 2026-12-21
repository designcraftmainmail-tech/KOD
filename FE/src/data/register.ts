import type { Person } from "./borrowers";
import type { Loan } from "./loans";

export const kinds = ["Loan","Lease","Investment","Sponsor","Borrowing"] as const;
export type Kind = typeof kinds[number];
export const products: Record<Kind,string[]> = {
  Loan: ["Personal loan","Business loan","Education loan"],
  Lease: ["Equipment lease"], Investment: ["Short-term investment","Long-term investment"],
  Sponsor: ["Sponsor funding"], Borrowing: ["Bank term loan","Gold loan","Youth loan","FD-backed loan"],
};
export const partyFor = { Loan:"Borrower", Lease:"Borrower", Sponsor:"Sponsor", Borrowing:"Lender", Investment:"Issuer" } as const;
export const accountTypes = ["Cash","Bank","Ledger"] as const;
export type Account = { id:number; name:string; kind:typeof accountTypes[number]; openingOn:string; opening:number; active:boolean; movement:number };
export type Due = { agreementId:number; sequence:number; date:string; principal:number; interest:number; fee:number; paid:number; principalPaid:number };
export type Agreement = {
  key:number; code:string; partyId:number; kind:Kind; product:string; funding:number;
  start:string; principal:number; bp:number|null; method:"Flat"|"Reducing"|"Manual";
  months:number; openingOn:string; opening:number; notes:string; dues:Due[];
  basis?:"Year"|"Month"; rateType?:"Fixed Rate"|"Variable Rate"; settlement?:Loan["settlement"];
};
export const total = (d:Due) => d.principal+d.interest+d.fee;
export const cash = (cents:number) => (cents/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
export const choices = <T extends string>(values:readonly T[]) => values.map(value=>({value,label:value}));
export const asOf = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

export function monthCutoff(month: string) {
  if (month === asOf.slice(0, 7)) return asOf;
  return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
}

export function project(a:Agreement, person:Pick<Person,"name"|"phone">, today=asOf):Loan {
  const next=a.dues.find(d=>d.paid<total(d));
  const paid=a.dues.reduce((sum,d)=>sum+d.principalPaid,0);
  const principal=a.opening || a.principal;
  const due=next?.date ?? "Paid in full";
  return {
    agreement:a, id:a.code, name:person.name, phone:person.phone, type:a.product,
    issued:a.start, issueDate:new Date(a.start+"T00:00:00"), due,
    dueDate:new Date((next?.date ?? a.start)+"T00:00:00"),
    months:a.months, principal:principal/100, paid:paid/100, percent:Math.floor(paid*100/principal),
    rate:a.bp===null?"—":a.bp/100+"% / "+(a.basis??"Year"),method:a.method,
    payment:next?(total(next)-next.paid)/100:0,
    status:!next?"Completed":next.date<today?"Overdue":new Date(next.date+"T00:00:00Z").getTime()-Date.parse(today)<=((7-new Date(today).getUTCDay())%7)*86400000?"Due this week":"Upcoming", settlement:a.settlement,
  };
}
