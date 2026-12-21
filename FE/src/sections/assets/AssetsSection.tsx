import { useState } from "react";
import { Link } from "react-router";
import Dropdown from "../../components/Dropdown";
import PortfolioCard from "../../components/dashboard/PortfolioCard";
import AssetDrawer from "../../components/assets/AssetDrawer";
import AssetTable from "../../components/assets/AssetTable";
import AssetSummary from "../../components/assets/AssetSummary";
import { useRegister } from "../../context/register";
import { balances, type Asset } from "../../data/assets";
import { months } from "../../data/payments";
import { useToast } from "../../context/useToast";
import "../dashboard/dashboard.css";
import "../payments/payments.css";
import "./assets.css";

export default function AssetsSection() {
  const [month, setMonth] = useState(months[0].value);
  const {assets,setAssets}=useRegister();
  const [drawer, setDrawer] = useState<Asset | "new" | null>(null);
  const toast = useToast();
  const rows = assets.filter(row => row.date.slice(0, 7) <= month);
  const totals = balances(rows);

  function save(asset: Asset) {
    const creating = drawer === "new";
    setAssets(previous => creating ? [asset, ...previous] :
      previous.map(row => row.id === asset.id ? asset : row));
    setDrawer(null);
    toast("success", creating ? "Asset added" : "Asset updated");
  }

  return (
    <section className="assets-workspace mx-auto max-w-[110rem]">
      <div className="mb-5 print:hidden">
        <div className="flex justify-center gap-4 py-3">
          <Link to="/dashboard" className="text-muted hover:text-white">Workspace</Link>
          <span>/</span><strong>Assets</strong>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Dropdown<string> label="Asset month" value={month} options={months.slice(0, 12)} onChange={setMonth} />
          <button className="cursor-pointer rounded-full bg-white px-5 py-2 text-black" onClick={() => setDrawer("new")}>+ Add Assets</button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)] xl:grid-rows-[auto_1fr] print:block">
        <div className="grid grid-cols-1 gap-4 md:max-xl:grid-cols-2 xl:contents print:hidden">
          <AssetSummary rows={rows} month={month} />
          <div className="md:max-xl:[&_.portfolio]:h-full xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start">
            <PortfolioCard totals={totals} />
          </div>
        </div>
        <AssetTable key={month + assets.length} rows={rows} month={month} onView={setDrawer} />
      </div>
      {drawer && <AssetDrawer asset={drawer === "new" ? undefined : drawer} month={month} rows={assets}
        onClose={() => setDrawer(null)} onSave={save} />}
    </section>
  );
}
