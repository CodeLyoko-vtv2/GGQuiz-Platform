import useUiStyle from "../../../hooks/useUiStyle";
import { t } from "../../../i18n";

/** Chữ trên tem theo phong cách; `code` là mật hiệu trang trí của Valorant, không dịch. */
function stampText(uiStyle, kind) {
  const known = kind === "known";
  if (uiStyle === "fantasy") return { label: known ? t("Thông thạo") : t("Tu luyện lại") };
  return { code: known ? "MASTERED //" : "RE-QUEUE //", label: known ? t("Đã biết") : t("Đang học") };
}

/**
 * Tem dấu ấn đóng lên xấp bài. `strength` (0..1) là độ đậm khi đang kéo thử;
 * bỏ trống là đã quyết định, tem đóng hẳn.
 */
export default function SortStamp({ kind, strength }) {
  const { uiStyle } = useUiStyle();
  const { code, label } = stampText(uiStyle, kind);
  const preview = strength !== undefined;

  return (
    <div className="gg-stamp-layer" aria-hidden="true">
      <div className="gg-stamp" data-kind={kind} data-preview={preview || undefined} style={preview ? { opacity: strength } : undefined}>
        {code ? <span className="gg-stamp__code">{code}</span> : null}
        <span className="gg-stamp__label">{label}</span>
      </div>
    </div>
  );
}
