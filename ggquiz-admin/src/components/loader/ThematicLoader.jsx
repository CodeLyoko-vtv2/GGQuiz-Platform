import LoaderGlyph from "./LoaderGlyph";
import useAdminTheme from "../../theme/useAdminTheme";
import "./loader.css";

/**
 * Hiệu ứng chờ theo phong cách đang chọn. `size`: "page", "section" hoặc "inline"
 * (chỉ hình, dùng làm chỉ báo của antd Spin và trong nút). Bản của web nằm ở components/common.
 */
export default function ThematicLoader({ size = "section", label = "Đang tải dữ liệu...", className = "" }) {
  const { style } = useAdminTheme();

  if (size === "inline") {
    return (
      <span className={`gg-loader gg-loader--inline ${className}`} aria-hidden="true">
        <LoaderGlyph style={style} compact />
      </span>
    );
  }

  const tactical = style === "valorant";

  return (
    <div role="status" className={`gg-loader gg-loader--${size} ${className}`}>
      <span className="gg-loader__stage" aria-hidden="true">
        <LoaderGlyph style={style} />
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
