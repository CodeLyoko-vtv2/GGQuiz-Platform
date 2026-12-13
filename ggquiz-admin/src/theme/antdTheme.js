import { theme as antd } from "antd";

const alpha = (hex, value) => `${hex}${Math.round(value * 255).toString(16).padStart(2, "0")}`;

/** Theme antd dựng từ một bảng màu trong palettes.js. */
export function buildAntdTheme(palette, mode) {
  const { bg, panel, row, text, muted, border, accent, accentText, accent2, onAccent, ok, radius } = palette;
  const selected = alpha(accent, 0.16);
  const hover = alpha(accent, 0.09);
  const menu = {
    itemBg: "transparent",
    subMenuItemBg: "transparent",
    itemColor: muted,
    itemHoverColor: text,
    itemHoverBg: hover,
    itemSelectedBg: selected,
    itemSelectedColor: accentText,
    itemBorderRadius: radius,
  };

  return {
    algorithm: mode === "light" ? antd.defaultAlgorithm : antd.darkAlgorithm,
    token: {
      colorPrimary: accent,
      colorInfo: accent2,
      colorSuccess: ok,
      colorLink: accentText,
      colorBgBase: bg,
      colorBgLayout: bg,
      colorBgContainer: panel,
      colorBgElevated: panel,
      colorText: text,
      colorTextHeading: text,
      colorTextSecondary: muted,
      colorTextTertiary: muted,
      colorTextLightSolid: onAccent,
      colorBorder: border,
      colorBorderSecondary: border,
      colorSplit: border,
      borderRadius: radius,
      borderRadiusLG: radius,
      borderRadiusSM: radius,
      borderRadiusXS: radius,
      fontFamily: palette.fontBody,
      controlOutline: alpha(accent, 0.28),
      boxShadow: "none",
      boxShadowSecondary: mode === "light" ? "0 12px 28px rgba(15,25,35,0.14)" : "0 12px 28px rgba(0,0,0,0.45)",
    },
    components: {
      Layout: { siderBg: panel, headerBg: panel, bodyBg: bg },
      Menu: menu,
      Table: { headerBg: row, headerColor: muted, rowHoverBg: hover, borderColor: border },
      Card: { headerBg: "transparent" },
      Button: { primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", primaryColor: onAccent, dangerColor: onAccent },
      Select: { optionSelectedBg: selected },
      Modal: { contentBg: panel, headerBg: panel },
      // Gợi ý luôn là chữ trắng trên nền mực, kể cả ở chế độ sáng
      Tooltip: { colorTextLightSolid: "#ffffff", colorBgSpotlight: "#0f1923" },
    },
  };
}
