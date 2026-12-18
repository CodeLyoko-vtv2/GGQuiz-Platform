// Màu và phông của theme hiện tại cho phần vẽ trên Canvas (CSS không với tới được).

export function readPalette() {
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const value = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
  return {
    panel: value("--gg-panel", "#16212e"),
    text: value("--gg-text", "#ece8e1"),
    muted: value("--gg-muted", "#9aa7b5"),
    border: value("--gg-border", "#263547"),
    accent: value("--gg-accent", "#ff4655"),
    accent2: value("--gg-accent-2", "#18e0b8"),
    accentText: value("--gg-accent-text", "#ff6673"),
    onAccent: value("--gg-on-accent", "#0f1923"),
    fontBody: value("--gg-font-body", "sans-serif"),
    fontDisplay: value("--gg-font-display", "sans-serif"),
    radius: parseFloat(value("--gg-radius", "0")) || 0,
    chamfer: root.dataset.style === "valorant",
  };
}

/** Gọi `onChange` khi người dùng đổi phong cách hoặc sáng / tối. Trả về hàm ngừng theo dõi. */
export function watchTheme(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-style", "data-theme"] });
  return () => observer.disconnect();
}
