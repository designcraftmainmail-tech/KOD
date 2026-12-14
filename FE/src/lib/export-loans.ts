import type { Loan, Profile } from "../data/loans";

export function exportLoans(loans: Loan[], profile: Profile) {
  const rows = [
    ["Loan ID", "Issued", profile, "Loan type", "Duration (months)", "Principal (LKR)", "Rate", "Method", "Next payment (LKR)", "Due", "Paid (%)", "Status"],
    ...loans.map(l => [l.id, l.issued, l.name, l.type, l.months, l.principal, l.rate, l.method, l.payment, l.due, l.percent, l.status]),
  ];
  downloadCsv(rows, profile === "Sponsor" ? "sponsor-loans.csv" : "loans.csv");
}

export function downloadCsv(rows: (string | number)[][], filename: string) {
  const csv = rows.map(row => row.map(value =>
    '"' + (typeof value === "string" && /^[=+@-]/.test(value) ? "'" : "") + String(value).replace(/"/g, '""') + '"'
  ).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
