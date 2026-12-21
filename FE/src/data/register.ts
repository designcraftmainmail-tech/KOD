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
export const asOf = "2026-12-19";

// Workbook examples, with confirmed activity through the sample cutoff. Money in cents.
export const accounts: Account[] = [
  {"id": 1, "name": "Cash desk", "kind": "Cash", "openingOn": "2026-11-01", "opening": 8000000, "active": true, "movement": 0},
  {"id": 2, "name": "Operating bank account", "kind": "Bank", "openingOn": "2026-11-01", "opening": 120000000, "active": true, "movement": 0},
  {"id": 3, "name": "Collections bank account", "kind": "Bank", "openingOn": "2026-11-01", "opening": 5000000, "active": true, "movement": 0},
  {"id": 4, "name": "Clearing ledger", "kind": "Ledger", "openingOn": "2026-11-01", "opening": 0, "active": true, "movement": 0},
  {"id": 5, "name": "Old cash desk", "kind": "Cash", "openingOn": "2026-11-01", "opening": 0, "active": false, "movement": 0},
];
export const agreements: Agreement[] = [
  {"key": 1, "code": "SP-001", "partyId": 2, "kind": "Sponsor", "product": "Sponsor funding", "funding": 0, "start": "2026-10-25", "principal": 50000000, "bp": 1200, "method": "Flat", "months": 2, "openingOn": "2026-11-01", "opening": 50000000, "notes": "Two monthly returns", "dues": [{"agreementId": 1, "sequence": 1, "date": "2026-11-25", "principal": 0, "interest": 500000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 1, "sequence": 2, "date": "2026-12-25", "principal": 50000000, "interest": 500000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 2, "code": "BK-001", "partyId": 4, "kind": "Borrowing", "product": "Bank term loan", "funding": 0, "start": "2026-11-12", "principal": 30000000, "bp": 1200, "method": "Reducing", "months": 2, "openingOn": "", "opening": 0, "notes": "Equal principal payments", "dues": [{"agreementId": 2, "sequence": 1, "date": "2026-12-12", "principal": 15000000, "interest": 300000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 2, "sequence": 2, "date": "2027-01-12", "principal": 15000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 3, "code": "LN-001", "partyId": 1, "kind": "Loan", "product": "Personal loan", "funding": 1, "start": "2026-11-19", "principal": 12000000, "bp": 1200, "method": "Flat", "months": 3, "openingOn": "", "opening": 0, "notes": "Monthly collection", "dues": [{"agreementId": 3, "sequence": 1, "date": "2026-12-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 3, "sequence": 2, "date": "2027-01-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 3, "sequence": 3, "date": "2027-02-19", "principal": 4000000, "interest": 120000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 4, "code": "LN-002", "partyId": 3, "kind": "Loan", "product": "Business loan", "funding": 1, "start": "2026-11-10", "principal": 15000000, "bp": 1200, "method": "Reducing", "months": 3, "openingOn": "", "opening": 0, "notes": "Interest on unpaid principal", "dues": [{"agreementId": 4, "sequence": 1, "date": "2026-12-10", "principal": 5000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 4, "sequence": 2, "date": "2027-01-10", "principal": 5000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 4, "sequence": 3, "date": "2027-02-10", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 5, "code": "LN-003", "partyId": 6, "kind": "Loan", "product": "Education loan", "funding": 0, "start": "2026-11-07", "principal": 5000000, "bp": 1200, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "Single installment", "dues": [{"agreementId": 5, "sequence": 1, "date": "2026-12-07", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 6, "code": "LS-001", "partyId": 1, "kind": "Lease", "product": "Equipment lease", "funding": 0, "start": "2026-11-12", "principal": 6000000, "bp": null, "method": "Manual", "months": 3, "openingOn": "", "opening": 0, "notes": "Signed schedule with service fees", "dues": [{"agreementId": 6, "sequence": 1, "date": "2026-12-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}, {"agreementId": 6, "sequence": 2, "date": "2027-01-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}, {"agreementId": 6, "sequence": 3, "date": "2027-02-12", "principal": 2000000, "interest": 450000, "fee": 50000, "paid": 0, "principalPaid": 0}]},
  {"key": 7, "code": "IN-001", "partyId": 5, "kind": "Investment", "product": "Short-term investment", "funding": 0, "start": "2026-11-05", "principal": 5000000, "bp": 1200, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "Collected at maturity", "dues": [{"agreementId": 7, "sequence": 1, "date": "2026-12-05", "principal": 5000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 8, "code": "IN-002", "partyId": 5, "kind": "Investment", "product": "Long-term investment", "funding": 0, "start": "2025-06-15", "principal": 10000000, "bp": null, "method": "Manual", "months": 24, "openingOn": "2026-11-01", "opening": 6000000, "notes": "Remaining capital only", "dues": [{"agreementId": 8, "sequence": 1, "date": "2027-06-15", "principal": 6000000, "interest": 600000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 9, "code": "SP-002", "partyId": 3, "kind": "Sponsor", "product": "Sponsor funding", "funding": 0, "start": "2026-11-28", "principal": 6000000, "bp": 1000, "method": "Flat", "months": 1, "openingOn": "", "opening": 0, "notes": "One return at maturity", "dues": [{"agreementId": 9, "sequence": 1, "date": "2026-12-28", "principal": 6000000, "interest": 50000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 10, "code": "BK-002", "partyId": 4, "kind": "Borrowing", "product": "Gold loan", "funding": 0, "start": "2026-07-01", "principal": 3000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 3000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 10, "sequence": 1, "date": "2027-01-01", "principal": 3000000, "interest": 150000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 11, "code": "BK-003", "partyId": 4, "kind": "Borrowing", "product": "Youth loan", "funding": 0, "start": "2026-07-01", "principal": 2000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 2000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 11, "sequence": 1, "date": "2027-01-01", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 12, "code": "BK-004", "partyId": 4, "kind": "Borrowing", "product": "FD-backed loan", "funding": 0, "start": "2026-07-01", "principal": 4000000, "bp": null, "method": "Manual", "months": 6, "openingOn": "2026-11-01", "opening": 4000000, "notes": "Existing debt at cutover", "dues": [{"agreementId": 12, "sequence": 1, "date": "2027-01-01", "principal": 4000000, "interest": 200000, "fee": 0, "paid": 0, "principalPaid": 0}]},
  {"key": 13, "code": "LN-004", "partyId": 7, "kind": "Loan", "product": "Personal loan", "funding": 0, "start": "2026-07-15", "principal": 10000000, "bp": 1200, "method": "Flat", "months": 5, "openingOn": "2026-11-01", "opening": 10000000, "notes": "Includes overdue installments", "dues": [{"agreementId": 13, "sequence": 1, "date": "2026-08-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 2, "date": "2026-09-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 3, "date": "2026-10-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 4, "date": "2026-11-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}, {"agreementId": 13, "sequence": 5, "date": "2026-12-15", "principal": 2000000, "interest": 100000, "fee": 0, "paid": 0, "principalPaid": 0}]},
];
export const parties: Pick<Person,"partyId"|"id"|"name"|"role"|"phone"|"email"|"address"|"notes">[] = [
  {"partyId": 1, "id": "P-001", "name": "Nila Perera", "role": "Borrower", "phone": "0000000001", "email": "contact1@example.invalid", "address": "Kandy", "notes": "Personal loan and lease"},
  {"partyId": 2, "id": "P-002", "name": "Sahan Dias", "role": "Sponsor", "phone": "0000000002", "email": "contact2@example.invalid", "address": "Galle", "notes": "Funds personal and business loans"},
  {"partyId": 3, "id": "P-003", "name": "Mali Silva", "role": "Both", "phone": "0000000003", "email": "contact3@example.invalid", "address": "Colombo", "notes": "Business borrower and sponsor"},
  {"partyId": 4, "id": "P-004", "name": "Harbour Demo Bank", "role": "Lender", "phone": "0000000004", "email": "contact4@example.invalid", "address": "Matara", "notes": "Provides credit to KOD"},
  {"partyId": 5, "id": "P-005", "name": "Dawn Demo Finance", "role": "Issuer", "phone": "0000000005", "email": "contact5@example.invalid", "address": "Jaffna", "notes": "Investment counterparty"},
  {"partyId": 6, "id": "P-006", "name": "Ilan Deen", "role": "Borrower", "phone": "0000000006", "email": "contact6@example.invalid", "address": "Negombo", "notes": "Education loan settled"},
  {"partyId": 7, "id": "P-007", "name": "Tara Fernando", "role": "Borrower", "phone": "0000000007", "email": "contact7@example.invalid", "address": "Kurunegala", "notes": "Existing loan at cutover"},
];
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
