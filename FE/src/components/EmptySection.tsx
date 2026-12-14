import NavIcon, { type NavIconName } from "./NavIcon";

type EmptySectionProps = {
  icon: NavIconName;
  title: string;
  description: string;
};

export default function EmptySection({ icon, title, description }: EmptySectionProps) {
  return (
    <section className="flex min-h-80 flex-col items-center justify-center rounded-3xl border border-white/10 bg-navbar px-6 py-12 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-full bg-nav-item [&>svg]:size-6">
        <NavIcon name={icon} />
      </div>
      <h2 className="text-xl font-medium">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{description}</p>
    </section>
  );
}
