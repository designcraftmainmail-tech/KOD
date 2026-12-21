import { activity, type Period, type snapshot } from "../../data/dashboard";
import { asOf } from "../../data/register";
import { signed } from "../../data/journal";
import { paymentSeries } from "../../data/payments";
import { useRegister } from "../../context/register";
import ActiveLoansCard from "../../components/dashboard/ActiveLoansCard";
import ActivityCard from "../../components/dashboard/ActivityCard";
import CashFlowCard from "../../components/dashboard/CashFlowCard";
import FundingCard from "../../components/dashboard/FundingCard";
import PortfolioCard from "../../components/dashboard/PortfolioCard";
import ProfitCard from "../../components/dashboard/ProfitCard";
import TransactionHistory from "../../components/dashboard/TransactionHistory";

export default function DashboardSection({report}:{report:ReturnType<typeof snapshot>}) {
  const books=useRegister();
  const {posted,outstanding,allocation,loans,sponsors}=report;
  const external=posted.filter(p=>p.kind!=="Transfer").map(p=>({...p,amount:signed(p)/100}));
  const getSeries=(period:Period)=>paymentSeries(external,asOf.slice(0,7),period);
  const transactions=external.map(p=>{
    const contract=books.contracts.find(a=>a.key===p.agreementId);
    const party=books.people.find(person=>person.partyId===contract?.partyId);
    const title=[p.reversalOf?"Reversal":"",p.kind,party?.name||p.category].filter(Boolean).join(" · ");
    return {id:p.id,title,amount:p.amount,detail:p.receiptNo+" · "+p.date,date:p.date};
  }).sort((a,b)=>b.date.localeCompare(a.date));
  return (
    <section aria-label="Financial overview" className="dashboard-grid w-full">
      <div className="dashboard-summary">
        <ProfitCard posted={posted} />
        <ActiveLoansCard loans={loans} />
        <FundingCard data={{sponsors:sponsors.length,total:outstanding.Sponsor/100}} />
      </div>
      <CashFlowCard getSeries={getSeries} kind="paid" heading="Total Loan Paid" />
      <CashFlowCard getSeries={getSeries} kind="expense" heading="Total Expense" />
      <PortfolioCard totals={allocation} link="/assets" />
      <ActivityCard ranges={activity(posted,asOf)} />
      <TransactionHistory transactions={transactions} />
    </section>
  );
}
