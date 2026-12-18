import { visibilityLabel } from "./examVisibility";
import { t } from "../i18n";

export { visibilityLabel };

export const STUDY_SET_VISIBILITY_OPTIONS = [
  {
    id: "public",
    get label() { return t("Công khai"); },
    get hint() { return t("Hiện trên trang tìm kiếm và khám phá. Mọi người đều xem được."); },
  },
  {
    id: "private",
    get label() { return t("Riêng tư"); },
    get hint() { return t("Chỉ bạn mới xem và học được."); },
  },
  {
    id: "unlisted",
    get label() { return t("Bất kỳ ai có đường liên kết"); },
    get hint() { return t("Không hiện trên trang tìm kiếm. Ai có link thì vào được."); },
  },
];

export const FOLDER_VISIBILITY_OPTIONS = [
  {
    id: "public",
    get label() { return t("Công khai"); },
    get hint() { return t("Hiện trên hồ sơ của bạn. Mọi người đều xem được các tài liệu công khai bên trong."); },
  },
  {
    id: "private",
    get label() { return t("Riêng tư"); },
    get hint() { return t("Chỉ bạn mới xem được hành trang."); },
  },
  {
    id: "unlisted",
    get label() { return t("Bất kỳ ai có đường liên kết"); },
    get hint() { return t("Không hiện công khai. Ai có link thì xem được, trừ tài liệu riêng tư."); },
  },
];
