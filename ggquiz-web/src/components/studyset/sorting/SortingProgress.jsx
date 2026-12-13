import { Check, X } from "lucide-react";
import { t } from "../../../i18n";

/** Tiến độ phân loại trực tiếp: "Đang học" lấp từ trái, "Đã biết" lấp từ phải (cùng phía với hướng vuốt). */
export default function SortingProgress({ known, learning, total }) {
  const share = (value) => `${total ? (value / total) * 100 : 0}%`;

  return (
    <div className="gg-sort-progress" role="status">
      <span className="gg-sort-count" data-kind="learning">
        <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
        <span className="gg-sort-count__label">{t("Đang học")}</span>
        <strong key={learning}>{learning}</strong>
      </span>
      <span className="gg-sort-bar" aria-hidden="true">
        <i data-kind="learning" style={{ width: share(learning) }} />
        <i data-kind="known" style={{ width: share(known) }} />
      </span>
      <span className="gg-sort-count" data-kind="known">
        <strong key={known}>{known}</strong>
        <span className="gg-sort-count__label">{t("Đã biết")}</span>
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    </div>
  );
}
