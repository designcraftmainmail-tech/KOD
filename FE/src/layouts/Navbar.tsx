import { Link, NavLink } from "react-router";
import logo from "../assets/KOD Logo.png";
import NavIcon from "../components/NavIcon";
import ProfileMenu from "../components/ProfileMenu";
import { navigation } from "../data/navigation";

export default function Navbar({ activeIndex }: { activeIndex: number }) {
  return (
    <header className="grid grid-cols-2 items-center bg-navbar px-5 py-3 text-white sm:px-8 lg:fixed lg:inset-x-0 lg:top-0 lg:z-40 lg:h-(--header-height) lg:grid-cols-[1fr_auto_1fr] lg:py-0">
      <Link to="/dashboard" className="justify-self-start focus-visible:opacity-70">
        <img src={logo} alt="KOD dashboard" width={108} height={60} />
      </Link>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 bg-nav-item pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-sm lg:static lg:col-start-2 lg:row-start-1 lg:rounded-full lg:py-0"
      >
        <div className="relative mx-auto grid max-w-3xl grid-cols-7 lg:max-w-none">
        {activeIndex >= 0 && <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 grid w-1/7 place-items-center motion-safe:transition-transform motion-safe:duration-200"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        >
          <span className="size-11 rounded-full bg-white lg:w-full" />
        </span>}
        {navigation.map(({ label, icon, to }) => (
          <NavLink
            key={to}
            to={to}
            className="relative flex min-h-11 items-center justify-center gap-2 rounded-full px-1 aria-[current=page]:text-black motion-safe:transition-colors max-lg:[&>svg]:size-5 max-lg:focus-visible:[&>svg]:scale-125 lg:hover:bg-white/10 xl:px-2 max-xl:text-xs"
          >
            <NavIcon name={icon} />
            <span className="max-lg:sr-only">{label}</span>
          </NavLink>
        ))}
        </div>
      </nav>
      <div className="flex items-center justify-self-end gap-4 lg:gap-6">
        <button
          type="button"
          aria-label="Notifications"
          disabled
          className="grid size-11 place-items-center rounded-full bg-nav-item"
        >
          <NavIcon name="bell" />
        </button>
        <ProfileMenu key={activeIndex} />
      </div>
    </header>
  );
}
