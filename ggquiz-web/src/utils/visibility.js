import { visibilityLabel } from "./examVisibility";

export { visibilityLabel };

export const STUDY_SET_VISIBILITY_OPTIONS = [
  {
    id: "public",
    label: "Công khai",
    hint: "Hiện trên trang tìm kiếm và khám phá. Mọi người đều xem được.",
  },
  {
    id: "private",
    label: "Riêng tư",
    hint: "Chỉ bạn mới xem và học được.",
  },
  {
    id: "unlisted",
    label: "Bất kỳ ai có đường liên kết",
    hint: "Không hiện trên trang tìm kiếm. Ai có link thì vào được.",
  },
];

export const FOLDER_VISIBILITY_OPTIONS = [
  {
    id: "public",
    label: "Công khai",
    hint: "Hiện trên hồ sơ của bạn. Mọi người đều xem được các tài liệu công khai bên trong.",
  },
  {
    id: "private",
    label: "Riêng tư",
    hint: "Chỉ bạn mới xem được thư mục.",
  },
  {
    id: "unlisted",
    label: "Bất kỳ ai có đường liên kết",
    hint: "Không hiện công khai. Ai có link thì xem được, trừ tài liệu riêng tư.",
  },
];
