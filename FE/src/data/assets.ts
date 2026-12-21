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

const holdings: Omit<Asset,"amount">[] = [
  {
    "id": "1",
    "code": "AS-001",
    "category": "Stocks",
    "name": "Dawn Foods",
    "date": "2026-12-19",
    "position": "120.0 shares",
    "detail": "DWN.X",
    "quantity": 120.0,
    "unitCost": 100.0,
    "unitPrice": 112.5,
    "ticker": "DWN.X",
    "shares": 120.0
  },
  {
    "id": "2",
    "code": "AS-002",
    "category": "Bonds",
    "name": "Harbour bond",
    "date": "2026-12-19",
    "position": "10.0 units",
    "detail": "HBR27",
    "quantity": 10.0,
    "unitCost": 980.0,
    "unitPrice": 1000.0,
    "ticker": "HBR27",
    "start": "2026-01-01",
    "maturity": "2027-01-01"
  },
  {
    "id": "3",
    "code": "AS-003",
    "category": "Gold",
    "name": "Gold 24K",
    "date": "2026-12-19",
    "position": "12.5 g",
    "detail": "24K",
    "quantity": 12.5,
    "unitCost": 23500.0,
    "unitPrice": 25000.0,
    "gold": {
      "weight": "12.5",
      "cost": "23500.0",
      "purity": "24K"
    }
  },
  {
    "id": "4",
    "code": "AS-004",
    "category": "Gold",
    "name": "Gold 22K",
    "date": "2026-12-19",
    "position": "8.25 g",
    "detail": "22K",
    "quantity": 8.25,
    "unitCost": 21100.0,
    "unitPrice": 22400.0,
    "gold": {
      "weight": "8.25",
      "cost": "21100.0",
      "purity": "22K"
    }
  },
  {
    "id": "5",
    "code": "AS-005",
    "category": "Gold",
    "name": "Gold 18K",
    "date": "2026-12-19",
    "position": "4.75 g",
    "detail": "18K",
    "quantity": 4.75,
    "unitCost": 18000.0,
    "unitPrice": 17200.0,
    "gold": {
      "weight": "4.75",
      "cost": "18000.0",
      "purity": "18K"
    }
  },
  {
    "id": "6",
    "code": "AS-006",
    "category": "Savings",
    "name": "Reserve savings",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "0072",
    "balance": 125000.0,
    "rate": 4.5,
    "savings": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0072",
      "rate": 4.5
    }
  },
  {
    "id": "7",
    "code": "AS-007",
    "category": "FD",
    "name": "December deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "At maturity",
    "balance": 200000.0,
    "rate": 9.25,
    "start": "2025-12-30",
    "maturity": "2026-12-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0184",
      "interest": 9.25,
      "start": "2025-12-30",
      "maturity": "2026-12-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "At maturity"
    }
  },
  {
    "id": "8",
    "code": "AS-008",
    "category": "FD",
    "name": "Monthly deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Monthly",
    "balance": 150000.0,
    "rate": 8.55,
    "start": "2026-04-30",
    "maturity": "2027-04-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "0029",
      "interest": 8.55,
      "start": "2026-04-30",
      "maturity": "2027-04-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Monthly"
    }
  },
  {
    "id": "9",
    "code": "AS-009",
    "category": "FD",
    "name": "Quarterly deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Quarterly",
    "balance": 250000.0,
    "rate": 9.0,
    "start": "2026-05-31",
    "maturity": "2027-05-31",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "9234",
      "interest": 9.0,
      "start": "2026-05-31",
      "maturity": "2027-05-31",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Quarterly"
    }
  },
  {
    "id": "10",
    "code": "AS-010",
    "category": "FD",
    "name": "Annual deposit",
    "date": "2026-12-19",
    "position": "Harbour Demo Bank",
    "detail": "Annually",
    "balance": 300000.0,
    "rate": 10.25,
    "start": "2026-06-30",
    "maturity": "2028-06-30",
    "deposit": {
      "bank": "Harbour Demo Bank",
      "accountEnding": "4700",
      "interest": 10.25,
      "start": "2026-06-30",
      "maturity": "2028-06-30",
      "basis": "Year",
      "rateType": "Fixed Rate",
      "payment": "Annually"
    }
  }
];
export const sampleAssets:Asset[]=holdings.map(a=>({
  ...a,amount:a.balance??marketValue(a.quantity??0,a.unitPrice??0),
}));

export function balances(rows: Asset[]) {
  const totals = { Stocks: 0, Gold: 0, Savings: 0, FD: 0, Bonds: 0 };
  for (const row of rows) totals[row.category] += row.amount;
  return totals;
}

export const money = (value: number) => value.toLocaleString("en-US", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
