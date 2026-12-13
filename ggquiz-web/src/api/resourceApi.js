import api from "./client";
import { t } from "../i18n";

/** Mô tả từng loại tài liệu có menu "...": đường dẫn API, trang chỉnh sửa, tham số Thời khóa biểu. */
export const RESOURCES = {
  studyset: {
    apiPath: "/studysets",
    get noun() { return t("bộ thẻ"); },
    editPath: (id) => `/edit-set/${id}`,
    plannerParam: "studySet",
  },
  exam: {
    apiPath: "/exams",
    get noun() { return t("bí kíp"); },
    editPath: (id) => `/exams/${id}/edit`,
    plannerParam: "exam",
  },
  folder: {
    apiPath: "/folders",
    get noun() { return t("hành trang"); },
  },
};

/** Lưu hoặc bỏ lưu. Trả về trạng thái mới do máy chủ xác nhận. */
export async function toggleSaveResource(type, id) {
  const { data } = await api.post(`${RESOURCES[type].apiPath}/${id}/save`);
  return {
    isSaved: Boolean(data.isSaved),
    ...(data.saveCount == null ? {} : { saveCount: data.saveCount }),
  };
}

export async function deleteResource(type, id) {
  await api.delete(`${RESOURCES[type].apiPath}/${id}`);
}
