export const categories = ["Stocks", "Gold", "Savings", "FD", "Bonds"] as const;
export type Category = typeof categories[number];
export type Asset = {
  id: string;
  code:string;
  ticker?:string;
  quantity?:number;
  unitCost?:number;
  unitPrice?:number;
  balance?:number;
  rate?:number;
  start?:string;
  maturity?:string;
  name: string;
  category: Category;
  position: string;
  detail: string;
  amount: number;
  shares?: number;
  gold?: { weight: string; cost: string; purity: string };
  savings?: { bank: string; accountEnding: string; rate: number };
  deposit?: {
    interest: number;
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

export function marketValue(quantity:number,price:number){
  if(!Number.isFinite(quantity*1000)||!Number.isFinite(price*100))return NaN;
  const thousandths=Math.round(quantity*1000);
  const cents=Math.round(price*100);
  return Number(BigInt(thousandths)*BigInt(cents))/100000;
}

export function balances(rows: Asset[]) {
  const totals = { Stocks: 0, Gold: 0, Savings: 0, FD: 0, Bonds: 0 };
  for (const row of rows) totals[row.category] += row.amount;
  return totals;
}

export const money = (value: number) => value.toLocaleString("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
