import { monthCutoff } from "../../data/register";
import { useState, type FormEvent } from "react";
import { categories, marketValue, money, type Asset, type Category } from "../../data/assets";
import DatePicker from "../DatePicker";
import Dropdown from "../Dropdown";
import InputField from "../InputField";

type Props = { rows: Asset[]; month: string; asset?: Asset; editing: boolean; cancel: () => void; onSave: (asset: Asset) => void };
const names: Record<Category, string> = {
  Stocks: "Stocks", Gold: "Gold", Savings: "Savings Account", FD: "Fixed Deposit", Bonds: "Bonds",
};
const banks = ["BOC", "People’s Bank", "Commercial Bank", "Sampath Bank", "HNB", "NDB", "Seylan Bank", "Nations Trust Bank"];
const tickers = ["JKH.N0000", "COMB.N0000", "DIAL.N0000", "HNB.N0000"];

function Choice({ label, name, items, initial, allowOther = false }: {
  label: string; name: string; items: string[]; initial?: string; allowOther?: boolean;
}) {
  const [value, setValue] = useState(initial ?? items[0]);
  const options = [...new Set([...items, ...(initial ? [initial] : []), ...(allowOther ? ["Other"] : [])])];
  return (
    <div className="grid content-start gap-2">
      <span>{label}</span>
      <Dropdown<string> label={label} options={options.map(item => ({ value: item, label: item }))}
        value={value} onChange={setValue} />
      {value === "Other" && name === "rate" ?
        <InputField label={label} hideLabel placeholder="Annual rate" type="number" min="0" step="0.01" name={name} required /> :
        value === "Other" ?
        <InputField label={label} hideLabel placeholder={label} name={name} required pattern=".*\S.*" maxLength={50} /> :
        <input type="hidden" name={name} value={value} />}
    </div>
  );
}

export default function AssetForm(props: Props) {
  const [category, setCategory] = useState<Category>(props.asset?.category ?? "Stocks");
  const [revision, setRevision] = useState(0);
  return (
    <div className="asset-form">
      <div className="grid gap-2">
        <span>Asset Class</span>
        <fieldset disabled={!!props.asset}><Dropdown<Category> label="Asset Class" value={category} onChange={setCategory}
          options={categories.map(value => ({ value, label: names[value] }))} /></fieldset>
      </div>
      <AssetFields key={category + revision} {...props} category={category} clear={() => setRevision(r => r + 1)} />
    </div>
  );
}

function AccountNumber({ label, ending }: { label: string; ending?: string }) {
  return <InputField label={label} name="account" inputMode="numeric" pattern="[0-9]{4,24}"
     placeholder={ending ? "•••• " + ending : "Account number"} />;
}

function FixedDepositFields({ month, end, asset }: { month: string; end: string; asset?: Asset }) {
  const deposit = asset?.deposit;
  const [basis, setBasis] = useState(deposit?.basis ?? "Year");
  const [rateType, setRateType] = useState(deposit?.rateType ?? "Fixed Rate");
  const start = monthCutoff(month);
  const maturity = new Date(Date.UTC(Number(start.slice(0,4))+1, Number(start.slice(5,7))-1, Number(start.slice(8)))).toISOString().slice(0,10);
  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2">
      <Choice label="Bank" initial={deposit?.bank} name="bank" items={banks} allowOther />
      <AccountNumber label="Bank Account Number" ending={deposit?.accountEnding} />
      <div className="asset-amount relative">
        <InputField label="Deposit Principal (LKR)" name="amount" defaultValue={asset?.amount} type="number" min="0.01"
          max="99999999999.99" step="0.01" required placeholder="0.00" />
        <span className="absolute right-2 bottom-4 text-xs">LKR</span>
      </div>
      <div className="grid content-start gap-2">
        <span>Interest Rate</span>
        <div className="term-line">
          <InputField label="Interest rate in percent" name="interest" defaultValue={deposit?.interest} hideLabel type="number" required min="0" step="0.01" placeholder="0.00" />
          <span>% /</span>
          <Dropdown<string> label="Interest period" value={basis} onChange={setBasis}
            options={["Year", "Month"].map(value => ({ value, label: value }))} />
          <span>/</span>
          <Dropdown<string> label="Rate type" value={rateType} onChange={setRateType}
            options={["Fixed Rate", "Variable Rate"].map(value => ({ value, label: value }))} />
          <input type="hidden" name="basis" value={basis} />
          <input type="hidden" name="rateType" value={rateType} />
        </div>
      </div>
      <div className="grid gap-2">
        <span>Deposit Start Date</span>
        <DatePicker label="Deposit Start Date" name="start" min="1900-01-01" max={end} defaultValue={deposit?.start ?? start} />
      </div>
      <div className="deposit-maturity grid gap-2">
        <span>Maturity Date</span>
        <DatePicker label="Maturity Date" name="maturity" min={month + "-01"} max="9999-12-31" defaultValue={deposit?.maturity ?? maturity} />
      </div>
      <div className="sm:col-span-2">
        <Choice label="Interest Payment" name="payment" initial={deposit?.payment} items={["At maturity", "Monthly", "Quarterly", "Half-yearly", "Annually"]} />
      </div>
      <div className="grid gap-2">
        <span>Valuation / Statement Date</span>
        <DatePicker label="Valuation / Statement Date" name="date" min={month + "-01"} max={end} defaultValue={asset?.date ?? start} />
      </div>
    </div>
  );
}

function AssetFields({ category, rows, month, asset, editing, cancel, onSave, clear }: Props & { category: Category; clear: () => void }) {
  const [weight, setWeight] = useState(asset?.gold?.weight ?? "");
  const [cost, setCost] = useState(asset?.gold?.cost ?? "");
  const [error, setError] = useState("");
  const market=category==="Stocks"||category==="Bonds"||category==="Gold";
  const [price,setPrice]=useState(String(asset?.unitPrice??""));
  const [units,setUnits]=useState(String(Math.abs(asset?.quantity??0)||""));
  const quantity=Number(category==="Gold"?weight:units);
  const value=Number.isFinite(quantity)&&Number.isFinite(Number(price))?marketValue(quantity,Number(price)):0;
  const dateLabel="Valuation / Statement Date";
  const end = new Date(month + "-01T00:00:00Z");
  end.setUTCMonth(end.getUTCMonth() + 1, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (asset && !editing) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const date = read("date");
    let amount = market?value:Number(read("amount"));
    let position = read("position");
    let detail = read("detail");
    let shares: number | undefined;
    let gold: Asset["gold"];
    let savings: Asset["savings"];
    let deposit: Asset["deposit"];
    if (category === "FD") {
      const start = read("start");
      const maturity = read("maturity");
      if (maturity <= start || date < start || date > maturity) {
        setError("Maturity must follow the deposit start date. Choose a statement date within the deposit term.");
        return;
      }
      deposit = { start, maturity, bank: read("bank"), accountEnding: read("account").slice(-4) || asset?.deposit?.accountEnding || "",
        interest: Number(read("interest")), basis: read("basis"),
        payment: read("payment"), rateType: read("rateType") };
      const days = (Date.parse(maturity) - Date.parse(start)) / 86400000;
      position = days + (days === 1 ? " Day" : " Days");
      detail = read("interest") + "% / " + read("basis");
    } else if (category === "Stocks") {
      const sell = read("side") === "Sell";
      shares = Number(read("shares")) * (sell ? -1 : 1);
      detail = read("ticker").toUpperCase();
      position = (sell ? "Sell " : "Buy ") + Math.abs(shares) + " Shares";
      if (sell) amount = -amount;
    } else if (category === "Gold") {
      amount = value;
      gold = { weight, cost, purity: read("purity") };
      position = weight + " grams";
      detail = read("purity") + (cost ? " · Cost LKR " + money(Number(cost)) + "/g":"");
    } else if (category === "Savings") {
      savings = { bank: read("bank"), accountEnding: read("account").slice(-4) || asset?.savings?.accountEnding || "",
        rate: Number(read("rate").replace(/%$/, "")) };
      position = read("position") || savings.bank;
      detail = "Account ••" + savings.accountEnding + " · " + savings.rate;
    }
    const start=deposit?.start||read("start");
    const maturity=deposit?.maturity||read("maturity");
    if(start&&maturity&&start>=maturity){setError("Maturity must follow the start date.");return}
    if(!Number.isSafeInteger(Math.round(amount*100))){setError("Check the valuation amount.");return}
    const unitCost=category==="Gold"?cost:read("cost");
    const rate=deposit?.interest??savings?.rate??read("rate");
    const next:Asset = { id: asset?.id ?? crypto.randomUUID(),
      code:asset?.code??"AS-"+String(rows.length+1).padStart(3,"0"),category,name:read("name"),date,amount,
      position,detail,shares,deposit,gold,savings,start,maturity,rate:rate!==""?Number(rate):undefined,
      ticker:read("ticker").toUpperCase()||undefined, quantity:market?shares??quantity:undefined,
      unitPrice:market?Number(price):undefined,unitCost:unitCost?Number(unitCost):undefined,
      balance:market?undefined:amount };
    if (category === "Stocks") {
      const trades = [...rows.filter(row => row.id !== next.id), next]
        .filter(row => row.category === "Stocks" && (row.detail === detail || row.detail === asset?.detail))
        .sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
      const holdings = new Map<string, { shares: number; cents: number }>();
      for (const trade of trades) {
        const balance = holdings.get(trade.detail) ?? { shares: 0, cents: 0 };
        balance.shares += trade.shares ?? 0;
        balance.cents += Math.round(trade.amount * 100);
        if (balance.shares < 0 || balance.cents < 0) {
          setError("This change would exceed the shares or value available for " + trade.detail + " on " + trade.date + ".");
          return;
        }
        holdings.set(trade.detail, balance);
      }
    }
    onSave(next);
  }

  return (
    <form className="grid gap-7" onSubmit={submit} onInput={() => setError("")}>
      <InputField label="Holding Name" name="name" defaultValue={asset?.name} required pattern=".*\S.*" maxLength={70} placeholder="Holding name" />
      {category === "FD" ? <FixedDepositFields asset={asset} month={month} end={end.toISOString().slice(0, 10)} /> : <>
      <div className="grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2">
        {category === "Stocks" ? <>
          <Choice label="Ticker Symbol" name="ticker" initial={asset?.detail} items={tickers} allowOther />
          <InputField label="Number of Shares" name="shares" value={units} onChange={e=>setUnits(e.target.value)} type="number" step="0.001" min="0.001" max="999999999" required placeholder="Quantity" />
          <Choice label="Buy / Sell" name="side" initial={asset && asset.amount < 0 ? "Sell" : "Buy"} items={["Buy", "Sell"]} />
        </> : category === "Gold" ? <>
          <Choice label="Gold Purity" name="purity" initial={asset?.gold?.purity} items={["24K", "22K", "21K", "18K", "14K", "9K"]} />
          <InputField label="Weight (grams)" type="number" step="0.001" min="0.001" max="999999" required
            placeholder="0.000" value={weight} onChange={e => setWeight(e.target.value)} />
          <InputField label="Cost per gram (LKR)" type="number" step="0.01" min="0" max="99999999"
            placeholder="0.00" value={cost} onChange={e => setCost(e.target.value)} />
        </> : category === "Savings" ? <>
          <Choice label="Bank or Institution" initial={asset?.savings?.bank} name="bank" items={banks} allowOther />
          <AccountNumber label="Account Number" ending={asset?.savings?.accountEnding} />
          <Choice label="Annual Interest (%)" name="rate" initial={asset?.savings?.rate===undefined?undefined:asset.savings.rate+"%"} items={["2.5%", "3%", "3.5%", "4%", "5%", "6%"]} allowOther />
        </> : <>
          <InputField label="Ticker (optional)" name="ticker" defaultValue={asset?.ticker}/>
          <InputField label="Quantity" type="number" step="0.001" min="0.001" max="999999999" required value={units} onChange={e=>setUnits(e.target.value)}/>
          <InputField label="Rate (%)" type="number" name="rate" min="0" step="0.01" defaultValue={asset?.rate}/>
          <InputField label="Start Date" name="start" type="date" defaultValue={asset?.start}/>
          <InputField label="Maturity Date" name="maturity" type="date" defaultValue={asset?.maturity}/>
          <InputField label="Position" name="position" defaultValue={asset?.position} required pattern=".*\S.*" placeholder="Quantity or term" maxLength={50} />
          <InputField label="Details" name="detail" defaultValue={asset?.detail} placeholder="Rate or reference" maxLength={60} />
        </>}
        {market&&<>
          {category!=="Gold"&&<InputField label="Unit cost (optional)" name="cost" type="number" min="0" step="0.01" defaultValue={asset?.unitCost}/>}
          <InputField label="Current unit price (LKR)" type="number" step="0.01" required min="0" max="999999999" value={price} onChange={e=>setPrice(e.target.value)}/>
        </>}
        <div className="asset-amount relative">
          {market?<InputField label="Current market value" readOnly value={money(value)}/>:
            <InputField label="Account Balance (LKR)" name="amount" defaultValue={asset?.balance}
              type="number" min="0" max="99999999999.99" step="0.01" required/>}
          <span className="absolute right-2 bottom-4 text-xs">LKR</span>
        </div>
      </div>
      {category === "Savings" && asset && (
        <InputField label="Account name" name="position" defaultValue={asset.position} maxLength={50} />
      )}
      <div className="grid gap-2 sm:w-[48%]">
        <span>{dateLabel}</span>
        <DatePicker label={dateLabel} name="date" min={month + "-01"} defaultValue={asset?.date ?? monthCutoff(month)} max={end.toISOString().slice(0, 10)} />
      </div>
      </>}
      {error && <p role="alert" className="text-red-300">{error}</p>}
      {(!asset || editing) && <div className="grid grid-cols-2 gap-3">
        <button type="button" className="cursor-pointer rounded-full bg-field py-3 hover:bg-white/15" onClick={asset ? cancel : clear}>{asset ? "Cancel" : "Clear"}</button>
        <button className="cursor-pointer rounded-full bg-white py-3 text-black hover:bg-neutral-200">{asset ? "Save Changes" : "Create"}</button>
      </div>}
    </form>
  );
}
