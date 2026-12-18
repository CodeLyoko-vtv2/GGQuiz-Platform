import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getApiErrorMessage, isTokenValid } from "../api/client";
import { RESOURCES, deleteResource, toggleSaveResource } from "../api/resourceApi";
import { refreshStats } from "../utils/resourceStats";
import { t } from "../i18n";

/**
 * Nghiệp vụ của menu "...": lưu/bỏ lưu, thêm vào lịch, xóa.
 * `onChange(patch)` để trang gộp thay đổi vào dữ liệu của mình, `onDeleted(resource)` sau khi xóa xong.
 */
export default function useResourceActions({ type, resource, onChange, onDeleted }) {
  const navigate = useNavigate();
  const savingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const { noun, plannerParam } = RESOURCES[type];

  // Trang tài liệu có thể xem khi chưa đăng nhập, còn các thao tác này thì không
  const requireLogin = (action) => {
    if (isTokenValid()) return true;
    toast.error(t("Vui lòng đăng nhập để {action}.", { action }));
    return false;
  };

  const toggleSave = async () => {
    if (savingRef.current || !requireLogin(t("lưu {noun}", { noun }))) return;
    savingRef.current = true;
    // Dữ liệu không kèm lượt lưu (ví dụ thẻ sách) thì để số lấy từ máy chủ, không tự đoán
    const counted = resource.saveCount != null;
    const previous = {
      isSaved: Boolean(resource.isSaved),
      ...(counted ? { saveCount: resource.saveCount } : {}),
    };
    // Đổi ngay trên giao diện, máy chủ báo lỗi thì trả lại như cũ
    onChange?.({
      isSaved: !previous.isSaved,
      ...(counted ? { saveCount: Math.max(0, previous.saveCount + (previous.isSaved ? -1 : 1)) } : {}),
    });
    try {
      const result = await toggleSaveResource(type, resource.id);
      onChange?.(result);
      refreshStats(type, resource.id);
      toast.success(result.isSaved ? t("Đã lưu {noun}", { noun }) : t("Đã bỏ lưu {noun}", { noun }));
    } catch (error) {
      onChange?.(previous);
      toast.error(getApiErrorMessage(error));
    } finally {
      savingRef.current = false;
    }
  };

  const addToCalendar = () => {
    if (!requireLogin(t("thêm vào lịch"))) return;
    const params = new URLSearchParams({
      [plannerParam]: String(resource.id),
      title: resource.title || resource.name || "",
    });
    navigate(`/schedule?${params}`);
  };

  /** @returns {Promise<boolean>} đã xóa được hay chưa */
  const remove = async () => {
    setDeleting(true);
    try {
      await deleteResource(type, resource.id);
      toast.success(t("Đã xóa {noun}.", { noun }));
      onDeleted?.(resource);
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return false;
    } finally {
      setDeleting(false);
    }
  };

  return { toggleSave, addToCalendar, remove, deleting };
}
