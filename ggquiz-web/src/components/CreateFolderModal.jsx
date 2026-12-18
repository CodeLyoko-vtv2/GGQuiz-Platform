import { useCallback, useEffect, useState } from "react";
import { Lock } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../api/client";
import VisibilityModal from "./VisibilityModal";
import BackpackPicker from "./backpack/BackpackPicker";
import { BACKPACKS, backpackOf } from "../domain/backpack";
import { FOLDER_VISIBILITY_OPTIONS, visibilityLabel } from "../utils/visibility";
import { t } from "../i18n";

function CreateFolderModal({ open, onClose, onCreated, onUpdated, folder = null }) {
  const isEdit = Boolean(folder?.id);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibility, setVisibility] = useState(null);
  const [backpack, setBackpack] = useState(BACKPACKS[0].id);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const closePrivacy = useCallback(() => setPrivacyOpen(false), []);

  useEffect(() => {
    setPrivacyOpen(false);
    setLoading(false);
    setName(open ? folder?.name || "" : "");
    setDescription(open ? folder?.description || "" : "");
    setBackpack(folder?.id ? backpackOf(folder) : BACKPACKS[0].id);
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
  const body = { name: name.trim(), description: description.trim(), visibility, backpack };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      if (isEdit) {
        const folderId = Number(folder.id);
        if (!Number.isInteger(folderId) || folderId <= 0) {
          toast.error(t("Không xác định được hành trang cần sửa."));
          return;
        }
        const { data } = await api.put(`/folders/${folderId}`, body);
        toast.success(t("Đã cập nhật hành trang!"));
        onUpdated?.(data.folder);
      } else {
        const { data } = await api.post("/folders", body);
        toast.success(t("Đã tạo hành trang!"));
        onCreated?.(data.folder);
      }
      // Không gọi thêm onClose ở đây: trang cha đã tự đóng, gọi nữa sẽ kéo URL về /library
      // và hủy mất bước chuyển sang hành trang vừa tạo
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4 py-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? t("Chỉnh sửa hành trang") : t("Tạo hành trang")}
        className="gg-dialog max-h-full w-full max-w-lg overflow-y-auto p-6 shadow-2xl"
      >
        <h2 className="mb-4 text-center font-display text-xl font-bold text-gg-text">
          {isEdit ? t("Chỉnh sửa hành trang") : t("Tạo hành trang")}
        </h2>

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
          placeholder={t("Đặt tên cho hành trang của bạn")}
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-base text-gray-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
          autoFocus
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value.slice(0, 500))}
          rows={2}
          maxLength={500}
          placeholder={t("Lời giới thiệu ngắn (không bắt buộc): hành trang này giúp chinh phục điều gì?")}
          aria-label={t("Lời giới thiệu hành trang")}
          className="mt-3 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
        />

        <BackpackPicker value={backpack} onChange={setBackpack} />

        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <Lock className="h-4 w-4" />
          {visibility ? visibilityLabel(visibility) : t("Quyền riêng tư")}
        </button>
        {!visibility ? (
          <p className="mt-2 text-center text-xs font-semibold text-amber-600">
            {t("Chọn quyền riêng tư trước khi tạo hành trang.")}
          </p>
        ) : null}

        <VisibilityModal
          open={privacyOpen}
          value={visibility}
          options={FOLDER_VISIBILITY_OPTIONS}
          description={
            isEdit
              ? t("Chọn ai được xem hành trang này. Thay đổi có hiệu lực khi bạn lưu.")
              : t("Chọn rõ trước khi tạo hành trang. Hệ thống không tự gán Công khai hay Riêng tư giúp bạn.")
          }
          onClose={closePrivacy}
          onConfirm={setVisibility}
          shareUrl={isEdit ? `${window.location.origin}/folder/${folder.id}` : ""}
          noLinkMessage={t("Liên kết đầy đủ sẽ có sau khi bạn tạo hành trang.")}
        />

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
          >
            {t("Hủy")}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="rounded-full bg-purple-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
          >
            {loading
              ? isEdit
                ? t("Đang lưu...")
                : t("Đang tạo...")
              : isEdit
                ? t("Lưu")
                : t("Tạo")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateFolderModal;
