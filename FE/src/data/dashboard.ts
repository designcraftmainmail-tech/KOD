import { balances, type Asset } from "./assets.ts";
import { movement, remaining, signed, type Entry } from "./journal.ts";
import { asOf, type Account, type Agreement, type Kind } from "./register.ts";
import type { Person } from "./borrowers";

export const periods = ["Monthly", "Quarterly", "Yearly"] as const;
export type Period = typeof periods[number];
export type Books = {
  ledger: Account[];
  contracts: Agreement[];
  journal: Entry[];
  assets: Asset[];
  people: Pick<Person, "partyId" | "name">[];
};

export function periodStart(end: string, period: Period) {
  const m = Number(end.slice(5, 7));
  const first = period === "Monthly" ? m : period === "Quarterly" ? m - (m - 1) % 3 : 1;
  return end.slice(0, 5) + String(first).padStart(2, "0") + "-01";
}

// Cash and agreement balances use cents. A transfer has two account legs but no external flow.
export function cashFlow({ ledger, journal }: Books, from: string, end: string) {
  const prior = journal.filter(p => p.date < from);
  const entries = journal.filter(p => p.status === "Confirmed" && p.date >= from && p.date <= end);
  const accounts = ledger.filter(a => a.openingOn <= end).map(a => {
    const opening = a.opening + movement(prior, a.id);
    let receipts = 0, payouts = 0, transfers = 0;
    for (const p of entries) {
      if (p.kind === "Transfer") {
        if (p.account === a.id) transfers += signed(p);
        if (p.destination === a.id) transfers -= signed(p);
      } else if (p.account === a.id) {
        const value = signed(p);
        if (value > 0) receipts += value;
        else payouts -= value;
      }
    }
    const net = receipts - payouts;
    return { name: a.name, opening, receipts, payouts, transfers, net, closing: opening + net + transfers };
  });
  const total = accounts.reduce((sum, row) => ({
    opening: sum.opening + row.opening, receipts: sum.receipts + row.receipts,
    payouts: sum.payouts + row.payouts, transfers: sum.transfers + row.transfers,
    net: sum.net + row.net, closing: sum.closing + row.closing,
  }), { opening: 0, receipts: 0, payouts: 0, transfers: 0, net: 0, closing: 0 });
  return { accounts, total };
}

export function snapshot(books: Books, end = asOf) {
  const posted = books.journal.filter(p => p.status === "Confirmed" && p.date <= end);
  const outstanding: Record<Kind, number> = { Loan: 0, Lease: 0, Sponsor: 0, Borrowing: 0, Investment: 0 };
  const sponsors = new Map<number, { name: string; received: number; repayments: number; balance: number }>();
  const aging = ["Current / future", "1–30 days", "31–60 days", "61–90 days", "Over 90 days"]
    .map(label => ({ label, count: 0, principal: 0, charges: 0, due: 0 }));
  const agreements = books.contracts.filter(a => (a.openingOn || a.start) <= end).map(a => {
    const payments = posted.filter(p => p.agreementId === a.key);
    let received = a.opening, repayments = 0;
    for (const p of payments) {
      const sign = p.reversalOf ? -1 : 1;
      if (p.kind === "Disburse" || p.kind === "Fund") received += sign * p.cents;
      if (p.kind === "Repay" || p.kind === "Payout") repayments += sign * (p.cents - p.interest - p.fees);
    }
    const balance = received - repayments;
    outstanding[a.kind] += balance;
    if (a.kind === "Sponsor") {
      const row = sponsors.get(a.partyId) ?? {
        name: books.people.find(p => p.partyId === a.partyId)?.name ?? a.code,
        received: 0, repayments: 0, balance: 0,
      };
      row.received += received;
      row.repayments += repayments;
      row.balance += balance;
      sponsors.set(a.partyId, row);
    }
    let open = false;
    if (a.kind === "Loan") for (const d of a.dues) {
      const { principal, interest, fee } = remaining(payments, d);
      const due = principal + interest + fee;
      if (due <= 0) continue;
      open = true;
      const days = (Date.parse(end) - Date.parse(d.date)) / 86400000;
      const row = aging[[0, 30, 60, 90].filter(limit => days > limit).length];
      row.count++;
      row.principal += principal;
      row.charges += interest + fee;
      row.due += due;
    }
    return { agreement: a, balance, received, repayments, active: open || balance > 0 };
  });
  const allocation = balances(books.assets.filter(a => a.date <= end));
  const portfolio = Object.values(allocation).reduce((sum, value) => sum + value, 0);
  const overdue = aging.slice(1).reduce((sum, row) => sum + row.due, 0);
  const loans = agreements.filter(x => x.agreement.kind === "Loan");
  return { agreements, loans, aging, overdue, outstanding, sponsors: [...sponsors.values()], allocation, portfolio, posted };
}

export function activity(posted: Entry[], end: string) {
  const year = Number(end.slice(0, 4)), month = Number(end.slice(5, 7)), day = Number(end.slice(8));
  const point = (label: string, from: string, through: string) => {
    let income = 0, expenses = 0;
    for (const p of posted) {
      if (p.kind === "Transfer" || p.date < from || p.date > through) continue;
      const value = signed(p);
      if (value > 0) income += value;
      else expenses -= value;
    }
    return { label, income: income / 100, expenses: expenses / 100 };
  };
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 12 + i, 1));
    const prefix = date.toISOString().slice(0, 7);
    return point(date.toLocaleString("en", { month: "short", timeZone: "UTC" }), prefix + "-01", prefix + "-31");
  });
  const daily = Array.from({ length: day }, (_, i) => {
    const date = end.slice(0, 8) + String(i + 1).padStart(2, "0");
    return point(String(i + 1), date, date);
  });
  return {
    "1D": { title: end, points: daily.slice(-1) },
    "1M": { title: end.slice(0, 7), points: daily },
    "6M": { title: "6 months through " + end, points: monthly.slice(-6) },
    "1Y": { title: "12 months through " + end, points: monthly },
  };
}
