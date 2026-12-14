import { useEffect, useRef, useState } from "react";
import type { Asset } from "../../data/assets";
import DrawerHeader from "../DrawerHeader";
import AssetForm from "./AssetForm";

type Props = { asset?: Asset; rows: Asset[]; month: string; onClose: () => void; onSave: (asset: Asset) => void };

export default function AssetDrawer({ asset, rows, month, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog className="payment-drawer" ref={dialog} aria-labelledby="asset-title" onClose={onClose}>
      <DrawerHeader id="asset-title" title={editing ? "Edit Asset" : asset ? "Asset Details" : "Add New Asset"} onClose={onClose} />
      {asset && !editing && (
        <div className="flex items-center justify-between gap-3">
          <strong className="wrap-anywhere">{asset.name}</strong>
          <button type="button" className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-black"
            onClick={() => setEditing(true)}>Edit</button>
        </div>
      )}
      <fieldset disabled={!!asset && !editing} className="min-w-0 disabled:[&_button]:cursor-default">
        <AssetForm key={editing ? "edit" : "view"} asset={asset} rows={rows}
          month={asset?.date.slice(0, 7) ?? month} onSave={onSave}
          editing={editing} cancel={() => setEditing(false)} />
      </fieldset>
    </dialog>
  );
}
