import { asOf } from "./register.ts";
import type { Period } from "./dashboard";

export type FundingTerms = {
  total: number;
  interest: number;
  basis: "Year" | "Month";
  rate: "Fixed Rate" | "Variable Rate";
  period: number;
  unit: "Year" | "Month";
};

export type Payment = import("./journal").Entry & {
  name:string; amount:number; accountName:string; destinationName:string; code:string;
  original:string; allocation?:{interest:number;fees:number};
};

const currentMonth = new Date(asOf);

const monthName = (date: Date, month: "short" | "long") =>
  date.toLocaleString("en-US", { month, timeZone: "UTC" });

export const months = Array.from({ length: 36 }, (_, i) => {
  const date = new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth() - i, 1));
  const year = date.getUTCFullYear();
  return {
    value: date.toISOString().slice(0, 7),
    label: monthName(date, "long") + " " + year,
    short: monthName(date, "short"),
    quarter: "Q" + (Math.floor(date.getUTCMonth() / 3) + 1),
    year: String(year),
  };
});

export function paymentSeries(records: Pick<Payment,"amount"|"cents"|"status"|"kind"|"date">[], month: string, period: Period) {
  const selected = months.find(item => item.value === month);
  const groups = new Map<string, { label: string; paid: number; expense: number }>();
  for (const item of months) {
    if (item.value > month) continue;
    const label = period === "Monthly" ? item.short : period === "Quarterly" ? item.quarter : item.year;
    if (period === "Quarterly" && item.year !== selected?.year) break;
    if (period === "Monthly" && groups.size === 5) break;
    const bar = groups.get(label) ?? { label, paid: 0, expense: 0 };
    for (const row of records) {
      if (row.kind === "Transfer" || row.status !== "Confirmed" || !row.date.startsWith(item.value)) continue;
      if (row.amount > 0) bar.paid += row.cents;
      else bar.expense += row.cents;
    }
    groups.set(label, bar);
  }
  return [...groups.values()].reverse().map(bar=>({...bar,paid:bar.paid/100,expense:bar.expense/100}));
}

export const displayDate = (date: string) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
