import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { t } from "../../i18n";

const CLASS = "inline-flex shrink-0 cursor-pointer items-center gap-2 text-sm font-bold text-gg-muted transition-colors hover:text-gg-text";

/** Nút "← Quay lại" dùng chung: chỉ mũi tên và chữ, không khung. Có `to` thì là liên kết; `label` đổi chữ. */
export default function BackButton({ to, label, className = "", ...props }) {
  const content = (
    <>
      <ArrowLeft className="h-4 w-4" />
      {label || t("Quay lại")}
    </>
  );
  return to ? (
    <Link to={to} className={`${CLASS} ${className}`} {...props}>
      {content}
    </Link>
  ) : (
    <button type="button" className={`${CLASS} ${className}`} {...props}>
      {content}
    </button>
  );
}
