import LoaderGlyph from "./LoaderGlyph";
import useUiStyle from "../../hooks/useUiStyle";
import { t } from "../../i18n";

/**
 * Hiệu ứng chờ dùng chung, đổi theo phong cách: HUD chiến thuật (Valorant) hoặc ấn ký cổ ngữ (Fantasy).
 * `size`: "page" (cả màn hình đang tải), "section" (một vùng), "inline" (trong nút hoặc cạnh dòng chữ,
 * lấy màu chữ xung quanh và không tự đọc nhãn). Trang phục nằm ở styles/loader.css.
 */
function ThematicLoader({ size = "section", label = t("Đang tải dữ liệu..."), className = "" }) {
  const { uiStyle } = useUiStyle();

  if (size === "inline") {
    return (
      <span className={`gg-loader gg-loader--inline ${className}`} aria-hidden="true">
        <LoaderGlyph style={uiStyle} compact />
      </span>
    );
  }

  const tactical = uiStyle === "valorant";

  return (
    <div role="status" className={`gg-loader gg-loader--${size} ${className}`}>
      <span className="gg-loader__stage" aria-hidden="true">
        <LoaderGlyph style={uiStyle} />
      </span>
      {tactical ? (
        <span className="gg-loader__bar" aria-hidden="true">
          <span />
        </span>
      ) : null}
      <p className="gg-loader__label">
        {tactical ? <span aria-hidden="true">LOADING // </span> : null}
        {label}
      </p>
    </div>
  );
}

export default ThematicLoader;
