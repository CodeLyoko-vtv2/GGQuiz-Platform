import { useCallback, useEffect, useState } from "react";
import { Folder, Lock } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../api/client";
import VisibilityModal from "./VisibilityModal";
import { FOLDER_VISIBILITY_OPTIONS, visibilityLabel } from "../utils/visibility";

function CreateFolderModal({ open, onClose, onCreated, onUpdated, folder = null }) {
  const isEdit = Boolean(folder?.id);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibility, setVisibility] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const closePrivacy = useCallback(() => setPrivacyOpen(false), []);

  useEffect(() => {
    setPrivacyOpen(false);
    setLoading(false);
    setName(open ? folder?.name || "" : "");
    // Tạo mới thì bắt buộc người dùng tự chọn, không gán sẵn
    setVisibility(open ? folder?.visibility || null : null);
  }, [open, folder]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const canSubmit = name.trim().length > 0 && Boolean(visibility) && !loading;
  const body = { name: name.trim(), visibility };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      if (isEdit) {
        const folderId = Number(folder.id);
        if (!Number.isInteger(folderId) || folderId <= 0) {
          toast.error("Không xác định được thư mục cần sửa.");
          return;
        }
        const { data } = await api.put(`/folders/${folderId}`, body);
        toast.success("Đã cập nhật thư mục!");
        onUpdated?.(data.folder);
      } else {
        const { data } = await api.post("/folders", body);
        toast.success("Đã tạo thư mục!");
        onCreated?.(data.folder);
      }
      // Không gọi thêm onClose ở đây: trang cha đã tự đóng, gọi nữa sẽ kéo URL về /library
      // và hủy mất bước chuyển sang thư mục vừa tạo
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? "Chỉnh sửa thư mục" : "Tạo thư mục"}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-600">
            <Folder className="h-8 w-8" />
          </div>
        </div>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="Đặt tên cho thư mục của bạn"
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-base text-gray-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
          autoFocus
        />

        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Lock className="h-4 w-4" />
          {visibility ? visibilityLabel(visibility) : "Quyền riêng tư"}
        </button>
        {!visibility ? (
          <p className="mt-2 text-center text-xs font-semibold text-amber-600">
            Chọn quyền riêng tư trước khi tạo thư mục.
          </p>
        ) : null}

        <VisibilityModal
          open={privacyOpen}
          value={visibility}
          options={FOLDER_VISIBILITY_OPTIONS}
          description={
            isEdit
              ? "Chọn ai được xem thư mục này. Thay đổi có hiệu lực khi bạn lưu."
              : "Chọn rõ trước khi tạo thư mục. Hệ thống không tự gán Công khai hay Riêng tư giúp bạn."
          }
          onClose={closePrivacy}
          onConfirm={setVisibility}
          shareUrl={isEdit ? `${window.location.origin}/folder/${folder.id}` : ""}
          noLinkMessage="Liên kết đầy đủ sẽ có sau khi bạn tạo thư mục."
        />

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
          >
            {loading
              ? isEdit
                ? "Đang lưu..."
                : "Đang tạo..."
              : isEdit
                ? "Lưu"
                : "Tạo"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateFolderModal;
