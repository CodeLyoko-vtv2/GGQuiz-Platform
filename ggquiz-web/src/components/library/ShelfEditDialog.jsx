import { useState } from "react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../api/client";
import { t } from "../../i18n";
import StudyDialog from "../studyset/StudyDialog";

const FIELD = "w-full border border-gg-border bg-gg-input px-3 py-2 text-sm text-gg-text outline-none focus:border-gg-accent";

/** Sửa tên và mô tả một kệ sách (quản trị viên, giáo viên). `onSaved({ title, description })`. */
function ShelfEditDialog({ shelf, onClose, onSaved }) {
  const [title, setTitle] = useState(shelf.title || "");
  const [description, setDescription] = useState(shelf.description || "");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/admin/bookshelves/${shelf.id}`, { title, description });
      toast.success(t("Đã lưu {noun}", { noun: t("kệ sách") }));
      onSaved({ title: data.bookshelf.title, description: data.bookshelf.description });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setSaving(false);
    }
  };

  return (
    <StudyDialog title={t("Chỉnh sửa kệ sách")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-bold text-gg-text">
          {t("Tên kệ sách")}
          <input
            data-autofocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            required
            className={`mt-1 ${FIELD}`}
          />
        </label>
        <label className="block text-sm font-bold text-gg-text">
          {t("Mô tả")}
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={3}
            className={`mt-1 ${FIELD}`}
          />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="gg-btn px-4 py-2 text-sm">
            {t("Hủy")}
          </button>
          <button type="submit" disabled={saving || !title.trim()} className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-60">
            {saving ? t("Đang lưu...") : t("Lưu")}
          </button>
        </div>
      </form>
    </StudyDialog>
  );
}

export default ShelfEditDialog;
