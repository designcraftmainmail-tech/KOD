import { Outlet } from "react-router";
import background from "../assets/Black_background.png";
import logo from "../assets/KOD Logo.png";

export default function AuthLayout() {
  return (
    <main
      className="grid min-h-dvh place-items-center bg-cover bg-center px-6 py-8 text-[0.8125rem] text-muted"
      style={{ backgroundImage: `url("${background}")` }}
    >
      <div className="w-full max-w-[22rem] pb-6">
        <img
          src={logo}
          alt="KOD — Partner of your way"
          width={352}
          height={195}
          className="mb-[clamp(2rem,5.85svh,3.75rem)] w-full"
        />
        <Outlet />
      </div>
    </main>
  );
}
