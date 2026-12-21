import { NavLink, useOutlet } from "react-router";
import avatar from "../assets/profile-placeholder.svg";
import NavIcon from "../components/NavIcon";
import { useAuth } from "../context/useAuth";

const item = "flex min-h-12 items-center gap-3 rounded-full px-4 text-sm text-muted hover:bg-white/10 hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-black max-md:justify-center max-sm:gap-2 max-sm:px-2 max-sm:text-xs [&>svg]:fill-current [&>svg]:[fill-rule:evenodd]";

export default function ProfilePage() {
  const { state } = useAuth();
  const content = useOutlet();
  if (state.status !== "authenticated") return null;

  const { profile } = state;
  return (
    <div className="grid items-start gap-6 md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="Profile" className="grid grid-cols-[auto_1fr] gap-1 rounded-3xl bg-nav-item p-1.5 md:grid-cols-1 md:gap-2 md:p-3">
        <NavLink to="/profile" end className={item}>
          <NavIcon name="borrowers" />
          Overview
        </NavLink>
        <NavLink to="/profile/change-password" className={item}>
          <NavIcon name="lock" />
          Change password
        </NavLink>
      </nav>
      <div key={profile.id} className="min-w-0 md:min-h-80 md:border-l md:border-white/15 md:pl-8 lg:pl-12">
        {content ?? (
          <section aria-labelledby="profile-details" className="max-w-lg">
            <h2 id="profile-details" className="text-xl font-medium">Profile details</h2>
            <div className="mt-6 flex items-center gap-4">
              <img src={avatar} alt="" className="size-16 shrink-0 rounded-full border border-white/30" />
              <div className="min-w-0">
                <p className="text-lg font-medium wrap-anywhere">{profile.fullName}</p>
                <p className="mt-1 text-sm text-muted">{profile.role === "SUPER_ADMIN" ? "Super Admin" : profile.role}</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
