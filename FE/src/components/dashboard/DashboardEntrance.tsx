import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const DashboardProgress = createContext(1);
const format = new Intl.NumberFormat("en-US");

export function DashboardEntrance({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      const elapsed = Math.min(1, Math.max(0, now - start) / 850);
      setProgress(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    }
    function finish() {
      cancelAnimationFrame(frame);
      setProgress(1);
    }
    motion.addEventListener("change", finish);
    window.addEventListener("beforeprint", finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
      window.removeEventListener("beforeprint", finish);
    };
  }, []);

  return <DashboardProgress.Provider value={progress}>{children}</DashboardProgress.Provider>;
}

export function CountUp({ value }: { value: number }) {
  const progress = useContext(DashboardProgress);
  const final = format.format(value);
  if (progress === 1) return <>{final}</>;
  return (
    <>
      <span className="sr-only">{final}</span>
      <span aria-hidden="true">{format.format(Math.round(value * progress) || 0)}</span>
    </>
  );
}
