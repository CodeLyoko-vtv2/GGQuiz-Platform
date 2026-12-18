import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DoorOpen, X } from "lucide-react";
import useClickOutside from "../../hooks/useClickOutside";
import useJoinExam from "./useJoinExam";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

/** `initialCode`: mã điền sẵn khi mở từ liên kết mời. `onJoined` mặc định là đóng hộp thoại. */
function JoinExamModal({ open, onClose, initialCode = "", onJoined = onClose }) {
  const inputRef = useRef(null);
  const formRef = useRef(null);
  const [code, setCode] = useState("");
  const { join, loading } = useJoinExam(onJoined);
  useClickOutside(formRef, onClose, { enabled: open });

  useEffect(() => {
    if (open) {
      setCode(initialCode);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, initialCode]);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    join(code);
  };

  // Vẽ thẳng vào body: thanh trên cùng có lớp xếp chồng riêng, hộp thoại đặt trong đó sẽ bị che
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={t("Tham gia phòng thi")}
        className="gg-dialog relative w-full max-w-md p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label={t("Đóng")}
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <DoorOpen className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">{t("Tham gia phòng thi")}</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          {t("Nhập mã phòng do giáo viên cấp để vào kỳ thi thật.")}
        </p>
        <label className="mt-6 block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">
            {t("Mã phòng thi")}
          </span>
          <input
            ref={inputRef}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder={t("VD: {example}", { example: "7K2M9Q" })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.28em] text-slate-900 uppercase outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-70"
        >
          {loading ? <ThematicLoader size="inline" className="mr-2" /> : null}
          {loading ? t("Đang vào...") : t("Bắt đầu thi")}
        </button>
      </form>
    </div>,
    document.body
  );
}

export default JoinExamModal;
