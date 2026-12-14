import ActiveLoansCard from "../../components/dashboard/ActiveLoansCard";
import ActivityCard from "../../components/dashboard/ActivityCard";
import CashFlowCard from "../../components/dashboard/CashFlowCard";
import FundingCard from "../../components/dashboard/FundingCard";
import PortfolioCard from "../../components/dashboard/PortfolioCard";
import ProfitCard from "../../components/dashboard/ProfitCard";
import TransactionHistory from "../../components/dashboard/TransactionHistory";

export default function DashboardSection() {
  return (
    <section aria-label="Financial overview" className="dashboard-grid w-full">
      <div className="dashboard-summary">
        <ProfitCard />
        <ActiveLoansCard />
        <FundingCard />
      </div>
      <CashFlowCard kind="paid" />
      <CashFlowCard kind="expense" />
      <PortfolioCard />
      <ActivityCard />
      <TransactionHistory />
    </section>
  );
}
