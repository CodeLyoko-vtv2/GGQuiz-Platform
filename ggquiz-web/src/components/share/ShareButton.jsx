import { useState } from "react";
import { Share2 } from "../icons";
import ShareModal from "./ShareModal";
import { t } from "../../i18n";

/** Nút "Chia sẻ" đứng riêng kèm hộp thoại, cho những trang không có menu "...". */
function ShareButton({ className = "gg-btn px-3 py-2 text-sm", ...share }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-sfx onClick={() => setOpen(true)} className={className}>
        <Share2 className="h-4 w-4" />
        {t("Chia sẻ")}
      </button>
      <ShareModal open={open} onClose={() => setOpen(false)} {...share} />
    </>
  );
}

export default ShareButton;
