// Demo records use day offsets so the weekly filter stays useful.
type Sample = [string, number, number, number, number];
const samples: Sample[] = [
  ["Dinesh Gamage", 15, 40, 2, 24],
  ["Amaya Silva", 10, 20, -4, 12],
  ["Kavindu Perera", 5, 50, 0, 12],
  ["Nethmi Fernando", 15, 70, 12, 36],
  ["Ravi Kumar", 6, 100, -3, 12],
  ["Anjali Dias", 12, 30, -8, 24],
  ["Shehan Jayasuriya", 4, 60, 15, 36],
  ["Malini Costa", 8, 80, 1, 24],
  ["Roshan Silva", 9, 100, -20, 36],
  ["Ishara De Alwis", 5, 10, -2, 12],
  ["Nimal Fernando", 7, 50, 9, 24],
  ["Priya Raman", 3, 100, -10, 12],
];

const sponsors: Sample[] = [
  ["K. Sangakara", 13, 20, -4, 24],
  ["Dinesh Gamage", 15, 70, 0, 12],
  ["Sanjana Dias", 15, 70, 9, 24],
  ["Amal Silva", 15, 70, 14, 36],
  ["Maya Fernando", 8, 100, -1, 12],
  ["Nuwan Perera", 12, 35, -7, 24],
  ["Rekha Raman", 6, 65, 1, 36],
  ["Kamal De Silva", 9, 100, -12, 24],
  ["Shan Costa", 5, 40, 12, 12],
  ["Rohan Kumar", 4, 50, -3, 24],
  ["Nisha Jayasuriya", 7, 100, -8, 36],
  ["Ravi Dias", 11, 80, 2, 12],
];

export type Profile = "Borrower" | "Sponsor";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric",
});

export const money = (amount: number) => "LKR " + amount.toLocaleString("en-US");

export function sampleLoans(today: Date, profile: Profile = "Borrower") {
  const sponsor = profile === "Sponsor";
  const sunday = 6 - ((today.getDay() + 6) % 7);
  return (sponsor ? sponsors : samples).map(([name, millions, percent, days, months], index) => {
    const due = new Date(today);
    due.setDate(today.getDate() + days);
    const issued = new Date(due);
    issued.setMonth(due.getMonth() - Math.max(1, Math.round(months * percent / 100)));
    const principal = millions * 1_000_000;
    const paid = principal * percent / 100;
    const completed = percent === 100;
    return {
      id: sponsor ? "LIB-" + (1208 - index) : "LN-" + (9088 - index),
      dueDate: due,
      issueDate: issued,
      name, principal, paid, percent, months,
      phone: "+94 7X XXX " + (1000 + index),
      issued: dateFormat.format(issued),
      rate: sponsor && index === 0 ? "12.9%" : "7.9%",
      method: "Flat rate",
      type: sponsor && index === 0 ? "Ministry of Crab" : "Personal loan",
      payment: completed ? 0 : Math.min(principal - paid, Math.round(principal / months)),
      due: completed ? "Paid in full" : dateFormat.format(due),
      status: completed ? "Completed" : days < 0 ? "Overdue" : days <= sunday ? "Due this week" : "Upcoming",
    };
  });
}

export type Loan = ReturnType<typeof sampleLoans>[number] & {
  settlement?: { method: string; amount: number; notes: string };
};

export function applyDemoPayment(loan: Loan, amount: number): Loan {
  const paid = Math.round((loan.paid + amount) * 100) / 100;
  const balance = Math.round((loan.principal - paid) * 100) / 100;
  const completed = balance === 0;
  const dueDate = new Date(loan.dueDate);
  const fullInstallment = amount === loan.payment;
  if (fullInstallment) {
    const day = dueDate.getDate();
    dueDate.setMonth(dueDate.getMonth() + 2, 0);
    dueDate.setDate(Math.min(day, dueDate.getDate()));
  }
  return {
    ...loan, paid, dueDate,
    percent: Math.floor(paid * 10000 / loan.principal) / 100,
    payment: fullInstallment
      ? Math.min(balance, Math.max(.01, Math.round(loan.principal * 100 / loan.months) / 100))
      : Math.round((loan.payment - amount) * 100) / 100,
    due: completed ? "Paid in full" : dateFormat.format(dueDate),
    status: completed ? "Completed" : fullInstallment ? "Upcoming" : loan.status,
  };
}
