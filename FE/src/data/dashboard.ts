// Sample dashboard figures in LKR, independent of the live account.
export const periods = ["Monthly", "Quarterly", "Yearly"] as const;
export type Period = (typeof periods)[number];
export const funding = { sponsors: 12, total: 50_000_000_000 };
export const loanCount = 300;

export const metrics = {
  Monthly: { profit: -50_000_000_000, active: 180 },
  Quarterly: { profit: -25_000_000_000, active: 216 },
  Yearly: { profit: -20_000_000_000, active: 265 },
};

export const bars = {
  Monthly: [
    { label: "Jan", paid: 15_000_000_000, expense: 11_500_000_000 },
    { label: "Feb", paid: 4_500_000_000, expense: 3_000_000_000 },
    { label: "Mar", paid: 10_000_000_000, expense: 12_000_000_000 },
    { label: "Apr", paid: 7_500_000_000, expense: 15_500_000_000 },
    { label: "May", paid: 13_000_000_000, expense: 8_000_000_000 },
  ],
  Quarterly: [
    { label: "Q1", paid: 28_000_000_000, expense: 24_000_000_000 },
    { label: "Q2", paid: 39_000_000_000, expense: 39_000_000_000 },
    { label: "Q3", paid: 19_000_000_000, expense: 49_000_000_000 },
    { label: "Q4", paid: 34_000_000_000, expense: 33_000_000_000 },
  ],
  Yearly: [
    { label: "2023", paid: 87_000_000_000, expense: 169_000_000_000 },
    { label: "2024", paid: 205_000_000_000, expense: 132_000_000_000 },
    { label: "2025", paid: 168_000_000_000, expense: 179_000_000_000 },
  ],
};

export const portfolio = [
  ["Stocks", 100000], ["Bonds", 100000], ["Gold", 100000],
  ["Savings", 100000, [["FD", 25000], ["Savings AC", 25000]]],
] as const;

export const transactions = [
  { id: 20, title: "Food Bill", amount: -1580.25, detail: "8 Nov · 08:10 PM" },
  { id: 19, title: "Payment Received | Raj Kumar", amount: 25000, detail: "LN001 · 8 Nov · 07:25 PM" },
  { id: 18, title: "Office Supplies", amount: -3250, detail: "8 Nov · 04:15 PM" },
  { id: 17, title: "Loan Repayment | Amaya Silva", amount: 42500, detail: "LN-9087 · 8 Nov · 02:20 PM" },
  { id: 16, title: "Bank Charges", amount: -350, detail: "8 Nov · 10:30 AM" },
  { id: 15, title: "Interest Received", amount: 7850, detail: "7 Nov · 05:40 PM" },
  { id: 14, title: "Sponsor Payment", amount: -55000, detail: "LIB-1208 · 7 Nov · 03:10 PM" },
  { id: 13, title: "Loan Repayment | Dinesh Gamage", amount: 32000, detail: "LN-9088 · 7 Nov · 11:15 AM" },
  { id: 12, title: "Electricity Bill", amount: -8900, detail: "6 Nov · 06:05 PM" },
  { id: 11, title: "Dividend Received", amount: 12800, detail: "6 Nov · 01:30 PM" },
  { id: 10, title: "Internet Bill", amount: -4500, detail: "6 Nov · 09:25 AM" },
  { id: 9, title: "Loan Repayment | Kavindu Perera", amount: 18750, detail: "LN-9086 · 5 Nov · 05:45 PM" },
  { id: 8, title: "Transport", amount: -2100, detail: "5 Nov · 02:15 PM" },
  { id: 7, title: "Deposit Interest", amount: 6350, detail: "5 Nov · 09:10 AM" },
  { id: 6, title: "Office Rent", amount: -65000, detail: "4 Nov · 04:20 PM" },
  { id: 5, title: "Loan Repayment | Anjali Dias", amount: 30000, detail: "LN-9083 · 4 Nov · 10:40 AM" },
  { id: 4, title: "Equipment Repairs", amount: -7200, detail: "3 Nov · 03:15 PM" },
  { id: 3, title: "Sponsor Funding", amount: 95000, detail: "3 Nov · 10:55 AM" },
  { id: 2, title: "Insurance Premium", amount: -13500, detail: "2 Nov · 11:40 AM" },
  { id: 1, title: "Loan Repayment | Priya Raman", amount: 22500, detail: "LN-9077 · 1 Nov · 09:30 AM" },
];

// Sample cash flows in LKR. The final day rolls up into November's totals.
const day = [
  { label: "00:00", income: 8500, expenses: 3200 },
  { label: "03:00", income: 4400, expenses: 1800 },
  { label: "06:00", income: 28700, expenses: 12500 },
  { label: "09:00", income: 86400, expenses: 36800 },
  { label: "12:00", income: 62500, expenses: 72300 },
  { label: "15:00", income: 128000, expenses: 45300 },
  { label: "18:00", income: 97500, expenses: 59600 },
  { label: "21:00", income: 36400, expenses: 21200 },
];

type ActivityPoint = (typeof day)[number];
function aggregate(label: string, points: ActivityPoint[]) {
  return {
    label,
    income: points.reduce((sum, point) => sum + point.income, 0),
    expenses: points.reduce((sum, point) => sum + point.expenses, 0),
  };
}

const month = [
  { label: "1–5", income: 1840000, expenses: 1250000 },
  { label: "6–10", income: 2330000, expenses: 980000 },
  { label: "11–15", income: 1560000, expenses: 1740000 },
  { label: "16–20", income: 2720000, expenses: 1420000 },
  { label: "21–25", income: 1990000, expenses: 830000 },
  aggregate("26–30", [...day, { label: "26–29", income: 2050000, expenses: 1050000 }]),
];

const year = [
  { label: "Dec", income: 8900000, expenses: 5100000 },
  { label: "Jan", income: 11500000, expenses: 6800000 },
  { label: "Feb", income: 9200000, expenses: 7400000 },
  { label: "Mar", income: 12800000, expenses: 4900000 },
  { label: "Apr", income: 8600000, expenses: 9400000 },
  { label: "May", income: 10300000, expenses: 5900000 },
  { label: "Jun", income: 9600000, expenses: 6100000 },
  { label: "Jul", income: 13800000, expenses: 8500000 },
  { label: "Aug", income: 11700000, expenses: 5600000 },
  { label: "Sep", income: 14500000, expenses: 7200000 },
  { label: "Oct", income: 10400000, expenses: 9600000 },
  aggregate("Nov", month),
];

export const ranges = {
  "1D": { title: "30 Nov 2026", points: day },
  "1M": { title: "November 2026", points: month },
  "6M": { title: "Jun – Nov 2026", points: year.slice(-6) },
  "1Y": { title: "Dec 2025 – Nov 2026", points: year },
};
