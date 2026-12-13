import { Link2, Lock } from "lucide-react";
import { t } from "../i18n";

/** Nhãn nhỏ cho nội dung không công khai; nội dung công khai thì không hiện gì. */
function VisibilityBadge({ visibility }) {
  if (visibility !== "private" && visibility !== "unlisted") return null;
  const Icon = visibility === "private" ? Lock : Link2;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 border border-gg-border px-1.5 py-0.5 text-[11px] font-bold text-gg-muted">
      <Icon className="h-3 w-3" />
      {visibility === "private" ? t("Riêng tư") : t("Chỉ có liên kết")}
    </span>
  );
}

export default VisibilityBadge;
