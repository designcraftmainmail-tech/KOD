import type { Period } from "./dashboard";

export type FundingTerms = {
  total: number;
  interest: number;
  basis: "Year" | "Month";
  rate: "Fixed Rate" | "Variable Rate";
  period: number;
  unit: "Year" | "Month";
};

export type Payment = {
  paymentId: string;
  recordedBy: string;
  allocation?: { interest: number; fees: number };
  id: string;
  name: string;
  category: "Loan Payment" | "Sponsor Payout" | "Operating Expense";
  method: "Cash" | "Bank transfer";
  amount: number;
  date: string;
  status: "Completed" | "Pending" | "Rejected";
  receipt?: File;
  agreement?: { total: number; balance: number; installment: number; due: string };
};

const names = ["Dinesh Gamage", "Raj Kumar", "Amaya Silva", "Kavindu Perera", "Priya Raman", "Malini Costa", "Nuwan Perera", "Anjali Dias"];
const statuses: Payment["status"][] = [
  "Completed", "Pending", "Completed", "Rejected", "Pending", "Completed",
  "Pending", "Completed", "Pending", "Pending", "Pending", "Completed",
];
const days = [12, 8, 10, 9, 10, 7, 14, 5, 14, 18, 22, 3];
export const demoDate = "2026-12-14";

const monthName = (date: Date, month: "short" | "long") =>
  date.toLocaleString("en-US", { month, timeZone: "UTC" });

export const months = Array.from({ length: 36 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11 - i, 1));
  const year = date.getUTCFullYear();
  return {
    value: date.toISOString().slice(0, 7),
    label: monthName(date, "long") + " " + year,
    short: monthName(date, "short"),
    quarter: "Q" + (Math.floor(date.getUTCMonth() / 3) + 1),
    year: String(year),
  };
});

export const samplePayments = months.flatMap(({ value }, m) =>
  statuses.map((status, i): Payment => {
    const category = i === 3 || i === 8 ? "Operating Expense" : i % 2 === 0 ? "Sponsor Payout" : "Loan Payment";
    const prefix = category === "Loan Payment" ? "LN" : category === "Sponsor Payout" ? "SN" : "EX";
    const installment = 15000 + ((m * (i + 3) + i * 2) % 9) * 5000;
    const date = value + "-" + String(days[i]).padStart(2, "0");
    return {
      id: prefix + "-" + (9088 - m * 12 - i),
      paymentId: "PAY-" + (12345 + m * 12 + i),
      recordedBy: "Agent " + (1 + i % 3),
      allocation: status === "Completed" && category !== "Operating Expense"
        ? { interest: 500, fees: 0 } : undefined,
      name: category === "Operating Expense" ? (i === 3 ? "Office supplies" : "Office rent") : names[(i + m) % names.length],
      category, status,
      method: i % 2 ? "Bank transfer" : "Cash",
      amount: (category === "Loan Payment" ? 1 : -1) * installment,
      date,
      agreement: { total: installment * 12, balance: installment * (4 + i % 6), installment, due: date },
    };
  })
);

export function paymentSeries(records: Payment[], month: string, period: Period) {
  const selected = months.find(item => item.value === month);
  const groups = new Map<string, { label: string; paid: number; expense: number }>();
  for (const item of months) {
    if (item.value > month) continue;
    const label = period === "Monthly" ? item.short : period === "Quarterly" ? item.quarter : item.year;
    if (period === "Quarterly" && item.year !== selected?.year) break;
    if (period === "Monthly" && groups.size === 5) break;
    const bar = groups.get(label) ?? { label, paid: 0, expense: 0 };
    for (const row of records) {
      if (row.status !== "Completed" || !row.date.startsWith(item.value)) continue;
      if (row.amount > 0) bar.paid += row.amount;
      else bar.expense -= row.amount;
    }
    groups.set(label, bar);
  }
  return [...groups.values()].reverse();
}

export const displayDate = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
