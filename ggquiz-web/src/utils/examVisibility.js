import { t } from "../i18n";

export const EXAM_VISIBILITY = {
  public: "public",
  private: "private",
  unlisted: "unlisted",
};

export const EXAM_VISIBILITY_OPTIONS = [
  {
    id: "public",
    get label() { return t("Công khai"); },
    get hint() { return t("Hiện trên trang Bí kíp luyện rồng. Mọi người đều xem được."); },
  },
  {
    id: "private",
    get label() { return t("Riêng tư"); },
    get hint() { return t("Chỉ bạn mới xem, thi thử và tổ chức thi được."); },
  },
  {
    id: "unlisted",
    get label() { return t("Bất kỳ ai có đường liên kết"); },
    get hint() { return t("Không hiện trên trang Bí kíp luyện rồng. Ai có link thì vào được."); },
  },
];

export function visibilityLabel(value) {
  return EXAM_VISIBILITY_OPTIONS.find((item) => item.id === value)?.label || t("Quyền riêng tư");
}
