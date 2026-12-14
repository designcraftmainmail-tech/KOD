import DashboardSection from "../sections/dashboard/DashboardSection";
import LoanTableSection from "../sections/dashboard/LoanTableSection";
import { DashboardEntrance } from "../components/dashboard/DashboardEntrance";
import "../sections/dashboard/dashboard.css";

export default function Dashboard() {
  return (
    <DashboardEntrance>
      <DashboardSection />
      <LoanTableSection />
      <LoanTableSection profile="Sponsor" />
    </DashboardEntrance>
  );
}
