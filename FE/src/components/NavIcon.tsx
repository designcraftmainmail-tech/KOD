const paths = {
  settings: "M10 2h4l.6 2.5 2 .9 2.3-1.2 2 3.5-1.9 1.8.3 2.5-.3 2.5 1.9 1.8-2 3.5-2.3-1.2-2 .9L14 22h-4l-.6-2.5-2-.9-2.3 1.2-2-3.5L5 14.5 4.7 12 5 9.5 3.1 7.7l2-3.5 2.3 1.2 2-.9ZM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z",
  logout: "M13 7V5a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h5a3 3 0 0 0 3-3v-2M7 12h15m-5-5 5 5-5 5",
  dashboard: "M2 12a10 10 0 1 1 20 0 10 10 0 0 1-20 0Zm4 1a6 6 0 0 1 12 0m-6 2 4-5M8 17h8",
  payments: "M2 5h20v14H2z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 12h.5m13 0h.5",
  loans: "M2 8 12 2l10 6H2Zm3 3v7m5-7v7m4-7v7m5-7v7M2 21h20",
  borrowers: "M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM4 21a8 7 0 0 1 16 0Z",
  reports: "M5 2h10l4 4v16H5zM14 2v5h5M9 11h6m-6 4h6m-6 4h3",
  assets: "M2 7l10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5",
  bell: "M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3ZM10 20q2 3 4 0",
};

export type NavIconName = keyof typeof paths;

export default function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      aria-hidden="true"
      className="size-[1.125rem] shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
