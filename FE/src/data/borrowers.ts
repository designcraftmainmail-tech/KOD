import { sampleLoans, type Loan, type Profile } from "./loans";

export type Instalment = { id: string; date: string; amount: number; loanId: string };
export type Person = {
  id: string;
  role: Profile;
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

export function demoPeople(): Person[] {
  const roles: Profile[] = ["Borrower", "Sponsor"];
  return roles.flatMap(role => {
    const source = sampleLoans(new Date(2026, 11, 14), role);
    return source.map((loan, index) => {
      const id = (role === "Borrower" ? "BR-" : "SP-") + (1001 + index);
      const loans = index === 0
        ? [loan, { ...source[2], id: role === "Borrower" ? "LN-9012" : "LIB-1190", name: loan.name, phone: loan.phone }]
        : [loan];
      const payments = loans.flatMap(item => {
        const count = Math.max(1, Math.round(item.months * item.percent / 100));
        return Array.from({ length: count }, (_, i) => {
          const day = new Date(item.dueDate);
          day.setMonth(day.getMonth() - i - 1, 5);
          return {
            id: item.id + "-" + (count - i),
            loanId: item.id,
            date: day.toISOString().slice(0, 10),
            amount: Math.floor(item.paid / count) + (i < item.paid % count ? 1 : 0),
          };
        });
      });
      return {
        id, role, name: loan.name, phone: loan.phone, loans, payments, files: [],
        email: id.toLowerCase() + "@example.com",
        nic: "XXXXXXXX" + (1000 + index),
        address: (index + 12) + ", Lake Road, Colombo, Sri Lanka",
        addressParts: { line: (index + 12) + ", Lake Road", city: "Colombo", country: "Sri Lanka" },
        birthday: (1990 + index) + "-03-12",
        blocked: index === 3,
      };
    });
  });
}

export function balances(person: Person, month: string) {
  const entries = person.payments.filter(item => item.date.slice(0, 7) <= month);
  const end = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 1);
  return person.loans.filter(loan => loan.issueDate < end).map(loan => {
    const paid = entries.reduce((sum, entry) => sum + (entry.loanId === loan.id ? entry.amount : 0), 0);
    const payment = Math.min(loan.principal - paid, Math.round(loan.principal / loan.months));
    return { ...loan, paid, payment, percent: Math.floor(paid / loan.principal * 100) };
  });
}
