type Props = { id: string; title: string; onClose: () => void };

export default function DrawerHeader({ id, title, onClose }: Props) {
  return (
    <div className="drawer-header sticky z-30 flex items-center justify-between gap-3">
      <h2 id={id} className="text-xl font-medium">{title}</h2>
      <button type="button" aria-label="Close" onClick={onClose}
        className="size-11 shrink-0 cursor-pointer rounded-full bg-field text-2xl hover:bg-neutral-700">
        ×
      </button>
    </div>
  );
}
