import { useState } from "react";
import type { activity } from "../../data/dashboard";

const series = [
  { key: "income", label: "Income", color: "text-emerald-400" },
  { key: "expenses", label: "Expenses", color: "text-red-400" },
] as const;

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const ticks = [100, 75, 50, 25, 0];

export default function ActivityCard({ranges}:{ranges:ReturnType<typeof activity>}) {
  const [range, setRange] = useState<keyof typeof ranges>("1D");
  const [active, setActive] = useState<number | null>(null);
  const { title, points } = ranges[range];
  const peak = Math.max(1, ...points.flatMap(point => [point.income, point.expenses]));
  const step = 10 ** Math.floor(Math.log10(peak / 4));
  const ceiling = Math.ceil(peak / (4 * step)) * 4 * step;
  const x = (index: number) => (index + 0.5) * 100 / points.length;
  const y = (value: number) => 100 - value * 100 / ceiling;
  const current = active === null ? null : points[active];

  function curve(key: (typeof series)[number]["key"]) {
    const heights = points.map(point => y(point[key]));
    // Flatten at turning points so the curve never invents peaks or dips.
    const slopes = heights.map((height, i) => {
      const left = height - heights[i - 1];
      const right = heights[i + 1] - height;
      if (i === 0) return right;
      if (i === heights.length - 1) return left;
      return left * right > 0 ? (2 * left * right) / (left + right) : 0;
    });
    const dx = 100 / points.length / 3;
    let path = `M ${x(0)} ${heights[0]}`;
    for (let i = 1; i < heights.length; i++) {
      path += ` C ${x(i - 1) + dx} ${heights[i - 1] + slopes[i - 1] / 3}`;
      path += ` ${x(i) - dx} ${heights[i] - slopes[i] / 3} ${x(i)} ${heights[i]}`;
    }
    return path;
  }

  return (
    <article className="dash-panel activity">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{title}</span>
        <div className="flex gap-1">
          {(["1D", "1M", "6M", "1Y"] as const).map(item => (
            <button key={item} type="button" className="dash-chip" aria-pressed={range === item}
              onClick={() => { setActive(null); setRange(item); }}>
              {item}
            </button>
          ))}
        </div>
      </div>
      <h2 className="text-[1.5em] font-bold">Activity</h2>
      <figure className="mt-3 flex flex-1 flex-col">
        <div className="mb-4 flex min-h-12 flex-wrap items-center justify-center gap-x-3 text-xs tabular-nums">
          {current ? (
            <>
              <strong>{current.label}</strong>
              {series.map(({ key, label, color }) => (
                <span key={key} className={color}>{label} · LKR {current[key].toLocaleString("en-US")}</span>
              ))}
            </>
          ) : <span className="text-muted">Sample activity · LKR</span>}
        </div>
        <div className="grid flex-1 grid-cols-[4em_1fr] grid-rows-[1fr_auto] gap-x-2 gap-y-3">
          <div className="relative text-right text-muted" aria-hidden="true">
            {ticks.map(tick => (
              <div key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: 100 - tick + "%" }}>
                {compact.format(ceiling * tick / 100)}
              </div>
            ))}
          </div>
          <div className="relative flex min-h-44" onPointerLeave={event => {
            if (event.pointerType === "mouse") setActive(null);
          }}>
            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
              {ticks.map(tick => (
                <line key={tick} x1="0" x2="100" y1={tick} y2={tick} stroke="white"
                  strokeOpacity=".13" vectorEffect="non-scaling-stroke" />
              ))}
              {series.map(({ key, color }) => (
                <path key={key} className={`activity-curve ${color}`} stroke="currentColor" strokeWidth="2.5"
                  strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
                  strokeDasharray={key === "expenses" ? "6 4" : undefined}
                  d={curve(key)} />
              ))}
            </svg>
            {points.map((point, i) => (
              <button key={point.label} type="button"
                className="relative flex-1 cursor-crosshair rounded-md aria-pressed:bg-white/5 focus-visible:bg-white/10"
                aria-pressed={i === active}
                onPointerEnter={event => { if (event.pointerType === "mouse") setActive(i); }}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onKeyDown={event => { if (event.key === "Escape") setActive(null); }}>
                <span className="sr-only">{point.label}, Income LKR {point.income}, Expenses LKR {point.expenses}</span>
                {series.map(({ key, color }) => (
                  <span key={key} style={{ top: y(point[key]) + "%", animationDelay: x(i) * 8.5 + "ms" }}
                    className={`activity-point absolute left-1/2 size-2 -translate-1/2 rounded-full bg-current motion-safe:transition-transform ${color} ${i === active ? "scale-150" : ""}`} />
                ))}
              </button>
            ))}
          </div>
          <div className="col-start-2 flex text-center text-muted" aria-hidden="true">
            {points.map((point, i) => (
              <span key={point.label} className="flex-1">
                {points.length <= 6 || i % Math.ceil(points.length / 6) === 0 ? point.label : ""}
              </span>
            ))}
          </div>
        </div>
        <figcaption className="mt-5 flex justify-center gap-6">
          {series.map(({ key, label, color }) => (
            <span key={key} className="flex items-center gap-2">
              <span className={`w-5 border-t-2 ${color} ${key === "expenses" ? "border-dashed" : ""}`} />
              {label}
            </span>
          ))}
        </figcaption>
      </figure>
    </article>
  );
}
