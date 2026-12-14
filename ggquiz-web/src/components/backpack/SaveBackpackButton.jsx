import { useState } from "react";
import { Bookmark } from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { toggleBackpackSave } from "../../api/folderApi";
import { SAVED_ICON_CLASS } from "../common/savedStyle";
import { t } from "../../i18n";

/** Lưu hành trang của người khác; `onChange` nhận { isSaved, saveCount }. */
function SaveBackpackButton({ folder, onChange }) {
  const [busy, setBusy] = useState(false);
  const saved = Boolean(folder.isSaved);

  const toggle = async () => {
    setBusy(true);
    try {
      onChange(await toggleBackpackSave(folder.id));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={saved} className="gg-btn gap-2 px-4 py-2.5 text-sm">
      <Bookmark className={`h-4 w-4 ${saved ? SAVED_ICON_CLASS : ""}`} fill={saved ? "currentColor" : "none"} />
      {saved ? t("Đã lưu##backpack") : t("Lưu hành trang")}
      {folder.saveCount ? <span className="font-mono text-xs text-gg-muted">{folder.saveCount}</span> : null}
    </button>
  );
}

export default SaveBackpackButton;
