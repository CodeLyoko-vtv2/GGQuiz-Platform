/**
 * Phong cách giao diện (thẩm mỹ thuần túy: không đổi tên chức năng hay nội dung).
 * Thêm phong cách mới: thêm một mục ở đây, hai khối token trong styles/theme.css (sáng, tối),
 * một biểu trưng ở components/brand và tên phong cách vào script đầu index.html.
 */
export const UI_STYLE_REGISTRY = {
  // Tên riêng giữ nguyên ở mọi ngôn ngữ
  valorant: { name: "Valorant", favicon: "/favicon.svg", fonts: "Barlow · Be Vietnam Pro" },
  fantasy: { name: "Fantasy", favicon: "/favicon-fantasy.svg", fonts: "Philosopher · Be Vietnam Pro" },
};

export const UI_STYLES = Object.keys(UI_STYLE_REGISTRY);
export const DEFAULT_UI_STYLE = "valorant";

export const isUiStyle = (value) => UI_STYLES.includes(value);

/** Giá trị lạ hoặc rỗng quay về phong cách mặc định. */
export const normalizeUiStyle = (value) => (isUiStyle(value) ? value : DEFAULT_UI_STYLE);

export const uiStyleInfo = (style) => UI_STYLE_REGISTRY[normalizeUiStyle(style)];
export const uiStyleLabel = (style) => uiStyleInfo(style).name;

/** Phong cách kế tiếp trong danh sách, cho nút đổi nhanh một chạm. */
export const otherUiStyle = (style) =>
  UI_STYLES[(UI_STYLES.indexOf(normalizeUiStyle(style)) + 1) % UI_STYLES.length];
