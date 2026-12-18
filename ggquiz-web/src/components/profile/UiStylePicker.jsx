import { Check } from "lucide-react";
import { UI_STYLES, uiStyleInfo, uiStyleLabel, DEFAULT_UI_STYLE } from "../../domain/uiStyle";
import useUiStyle from "../../hooks/useUiStyle";
import { t } from "../../i18n";

const DESCRIPTIONS = {
  get valorant() {
    return t("Góc vát sắc nét, lưới kỹ thuật và điểm nhấn đỏ mạnh mẽ.");
  },
  get fantasy() {
    return t("Khung sách cổ, sắc tím và vàng, nét bo mềm mại.");
  },
};

const SWATCHES = ["--gg-bg", "--gg-surface", "--gg-border", "--gg-text", "--gg-accent", "--gg-accent-2"];

/**
 * Bản xem trước thật: khối bên trong mang đúng data-style + data-theme của phong cách đó
 * nên mọi token màu, phông chữ và góc vát đều được CSS tính lại cục bộ, không cần sao chép giá trị.
 */
function StylePreview({ style, theme }) {
  return (
    <span
      data-style={style}
      data-theme={theme}
      className="block overflow-hidden border p-2.5"
      style={{ background: "var(--gg-bg)", color: "var(--gg-text)", borderColor: "var(--gg-border)", fontFamily: "var(--gg-font-body)" }}
    >
      <span className="gg-hero gg-ornate block px-3 py-3">
        <span className="block text-lg leading-none font-bold" style={{ fontFamily: "var(--gg-font-display)", textTransform: style === "valorant" ? "uppercase" : "none" }}>
          {uiStyleLabel(style)}
        </span>
        <span className="gg-btn-primary mt-2.5 px-3 py-1 text-[11px]">{t("Tạo bộ thẻ")}</span>
      </span>
      <span className="mt-2.5 flex gap-1" aria-hidden="true">
        {SWATCHES.map((token) => (
          <span key={token} className="h-4 flex-1 border" style={{ background: `var(${token})`, borderColor: "var(--gg-border)" }} />
        ))}
      </span>
      <span className="mt-2 flex items-baseline gap-3" aria-hidden="true">
        <span className="text-2xl leading-none font-bold" style={{ fontFamily: "var(--gg-font-display)" }}>Aa</span>
        <span className="text-sm font-semibold">Aa</span>
        <span className="ml-auto text-[11px]" style={{ color: "var(--gg-muted)" }}>
          {uiStyleInfo(style).fonts}
        </span>
      </span>
    </span>
  );
}

/** Mục "Phong cách giao diện" trong Cài đặt: hai thẻ xem trước, chọn một. */
export default function UiStylePicker({ theme }) {
  const { uiStyle, setUiStyle } = useUiStyle();
  const previewTheme = theme === "dark" ? "dark" : "light";

  return (
    <div>
      <p className="text-sm font-bold">{t("Phong cách giao diện")}</p>
      <p className="mt-0.5 text-xs text-gg-muted">{t("Chỉ đổi màu sắc và phông chữ, các chức năng vẫn giữ nguyên.")}</p>
      <div role="radiogroup" aria-label={t("Phong cách giao diện")} className="mt-3 grid gap-3 sm:grid-cols-2">
        {UI_STYLES.map((style) => {
          const active = uiStyle === style;
          return (
            <button
              key={style}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setUiStyle(style)}
              className={`gg-cut-sm relative block border-2 p-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gg-accent ${
                active ? "border-gg-accent bg-gg-accent/10" : "border-gg-border hover:border-gg-accent/60"
              }`}
            >
              <StylePreview style={style} theme={previewTheme} />
              <span className="mt-2 flex items-center gap-2 px-1">
                <span className="font-display text-base font-bold">{uiStyleLabel(style)}</span>
                {style === DEFAULT_UI_STYLE ? (
                  <span className="border border-gg-border px-1.5 py-0.5 text-[10px] font-bold text-gg-muted uppercase">{t("Mặc định")}</span>
                ) : null}
                {active ? (
                  <span className="ml-auto flex h-5 w-5 items-center justify-center bg-gg-accent text-gg-on-accent" aria-hidden="true">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                ) : null}
              </span>
              <span className="mt-0.5 block px-1 pb-1 text-xs text-gg-muted">{DESCRIPTIONS[style]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
