import { useState } from "react";

/** Thay đổi ngay tại chỗ (lưu, đổi tên, xóa) từ menu "..." mà không phải tải lại cả lưới. */
export default function useEditableList(items) {
  const [patches, setPatches] = useState({});
  const [removed, setRemoved] = useState([]);
  return {
    list: items.filter((item) => !removed.includes(item.id)).map((item) => ({ ...item, ...patches[item.id] })),
    patch: (id, change) => setPatches((all) => ({ ...all, [id]: { ...all[id], ...change } })),
    remove: (id) => setRemoved((all) => [...all, id]),
  };
}
