import { project, asOf } from "./register";
import type { Loan } from "./loans";

export type Instalment = { id: string; date: string; amount: number; principal: number; sequence:number; loanId: string };
export const partyTypes = ["Borrower","Sponsor","Both","Lender","Issuer"] as const;
export type PartyType = typeof partyTypes[number];
export const matches = (role: PartyType, target: PartyType) => role === target || (role === "Both" && (target === "Sponsor" || target === "Borrower"));
export type Person = {
  partyId: number;
  notes?: string;
  id: string;
  role: PartyType;
  name: string;
  phone: string;
  email: string;
  nic: string;
  address: string;
  addressParts?: { line: string; city: string; country: string };
  birthday: string;
  photo?: string;
  bank?: { name: string; branch: string; account: string };
  blocked: boolean;
  loans: Loan[];
  payments: Instalment[];
  files: File[];
};

export function balances(person: Person, month: string) {
  const entries = person.payments.filter(item => item.date.slice(0, 7) <= month);
  const cutoff = month===asOf.slice(0,7)?asOf:month+"-"+new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate();
  return person.loans.filter(loan => (loan.agreement?.openingOn || loan.issued) <= cutoff).map(loan => {
    if (!loan.agreement) return loan;
    const dues=loan.agreement.dues.map(d=>{
      const allocated=entries.filter(e=>e.loanId===loan.id && e.sequence===d.sequence);
      return {...d,paid:allocated.reduce((sum,e)=>sum+Math.round(e.amount*100),0),
        principalPaid:allocated.reduce((sum,e)=>sum+Math.round(e.principal*100),0)};
    });
    return project({...loan.agreement,dues},person,cutoff);
  });
}
