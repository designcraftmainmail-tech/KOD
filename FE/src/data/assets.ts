export const categories = ["Stocks", "Gold", "Savings", "FD", "Bonds"] as const;
export type Category = typeof categories[number];
export type Asset = {
  id: string;
  name: string;
  category: Category;
  position: string;
  detail: string;
  amount: number;
  shares?: number;
  gold?: { weight: string; cost: string; purity: string };
  savings?: { bank: string; accountEnding: string; rate: string };
  deposit?: {
    interest: string;
    basis: string;
    bank: string;
    accountEnding: string;
    start: string;
    maturity: string;
    payment: string;
    rateType: string;
  };
  date: string;
};

const samples: [string, Category, string, string, number, string, number?][] = [
  ["John Keells Holdings", "Stocks", "6500 Shares", "JKH.N0000", 15000, "2026-12-12", 6500],
  ["Commercial Bank", "Stocks", "2500 Shares", "COMB.N0000", 15000, "2026-12-12", 2500],
  ["Auro Gold", "Gold", "8 grams", "24K", 15000, "2026-12-12"],
  ["NDB Bank", "FD", "180 Days", "11.5% Rate", 140000, "2026-12-12"],
  ["BOC Bank", "Savings", "BOC Youth Savings", "Account ••4421", 140000, "2026-12-12"],
  ["Treasury Bond", "Bonds", "5 Years", "10% Rate", 900000, "2026-11-20"],
  ["Dialog Axiata", "Stocks", "1200 Shares", "DIAL.N0000", 50000, "2026-10-08", 1200],
  ["People’s Bank", "Savings", "Regular Savings", "Account ••3510", 400000, "2026-09-19"],
  ["Sampath Bank", "FD", "365 Days", "9% Rate", 500000, "2026-07-14"],
  ["Gold Coins", "Gold", "16 grams", "22K", 628000, "2026-05-11"],
  ["Corporate Bond", "Bonds", "3 Years", "9.5% Rate", 600000, "2026-03-02"],
  ["HNB", "Stocks", "800 Shares", "HNB.N0000", 172000, "2026-01-03", 800],
];

const sampleDetails: Record<string, Pick<Asset, "deposit" | "gold" | "savings">> = {
  "Auro Gold": { gold: { weight: "8", cost: "1875", purity: "24K" } },
  "Gold Coins": { gold: { weight: "16", cost: "39250", purity: "22K" } },
  "BOC Bank": { savings: { bank: "BOC", accountEnding: "4421", rate: "2.5%" } },
  "People’s Bank": { savings: { bank: "People’s Bank", accountEnding: "3510", rate: "3%" } },
  "NDB Bank": { deposit: { bank: "NDB", accountEnding: "7231", interest: "11.5", basis: "Year",
    start: "2026-12-12", maturity: "2027-06-10", rateType: "Fixed Rate", payment: "At maturity" } },
  "Sampath Bank": { deposit: { bank: "Sampath Bank", accountEnding: "5162", interest: "9", basis: "Year",
    start: "2026-07-14", maturity: "2027-07-14", rateType: "Fixed Rate", payment: "At maturity" } },
};

export const sampleAssets: Asset[] = samples.map(([name, category, position, detail, amount, date, shares], i) =>
  ({ id: "AS-" + (1001 + i), name, category, position, detail, amount, date, shares, ...sampleDetails[name] }));

export function balances(rows: Asset[]) {
  const totals = { Stocks: 0, Gold: 0, Savings: 0, FD: 0, Bonds: 0 };
  for (const row of rows) totals[row.category] += row.amount;
  return totals;
}

export const money = (value: number) => value.toLocaleString("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
