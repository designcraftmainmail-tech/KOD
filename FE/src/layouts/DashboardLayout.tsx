import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { navigation } from "../data/navigation";
import Navbar from "./Navbar";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  const alternate = path === "/borrower_2";
  const activeIndex = navigation.findIndex(({ to }) => to === (alternate ? "/borrowers" : path));
  const title = alternate ? "Borrower_2" : navigation[activeIndex]?.label ?? "Dashboard";
  const overview = ["/dashboard", "/payments", "/loans", "/borrowers", "/assets"].includes(navigation[activeIndex]?.to);

  useEffect(() => {
    window.scrollTo(0, 0);
    const previousTitle = document.title;
    document.title = `${title} | KOD`;
    return () => {
      document.title = previousTitle;
    };
  }, [pathname, title]);

  return (
    <div className="isolate min-h-dvh bg-black text-white max-lg:pb-[calc(4.25rem+env(safe-area-inset-bottom))] lg:pt-(--header-height) lg:[--header-height:6.75rem]">
      {overview && <div aria-hidden="true" className="overview-background fixed inset-0 -z-10 print:hidden" />}
      <Navbar activeIndex={activeIndex} />
      <main key={pathname} className={overview ? "dashboard-page overview" : "dashboard-page mx-auto max-w-7xl px-6 py-8 sm:px-12"}>
        <h1 className={overview ? "sr-only" : "mb-7 text-3xl font-medium tracking-tight"}>{title}</h1>
        <Outlet />
      </main>
    </div>
  );
}
