import { useState } from "react";
import { HelpCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import { t } from "../../i18n";

const FAQ = [
  {
    get q() { return t("Làm sao để mở phòng thi live?"); },
    get a() { return t("Vào Bí kíp luyện rồng → mở một bí kíp của bạn → bấm Tổ chức thi live. Học sinh nhập mã phòng để vào."); },
  },
  {
    get q() { return t("Đổi phong cách, sáng tối hay ngôn ngữ ở đâu?"); },
    get a() {
      return t("Mở menu ảnh đại diện → Cài đặt tài khoản → Giao diện. Nút bảng màu trên thanh trên cùng đổi nhanh Valorant ↔ Fantasy.");
    },
  },
  {
    get q() { return t("XP và rank tính thế nào?"); },
    get a() {
      return t("Mỗi bộ thẻ, bí kíp và lần luyện quiz đều cộng XP. Đủ mốc sẽ lên Đồng, Vàng, Kim Cương rồi Challenger.");
    },
  },
];

function HelpModal() {
  const { modal, closeModal } = useUserSettings();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (modal !== "help") return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/users/feedback", { message });
      toast.success(t("Đã gửi phản hồi"));
      setMessage("");
      closeModal();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 px-4" onClick={closeModal}>
      <div
        className="gg-dialog max-h-[88vh] w-full max-w-xl overflow-y-auto p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-sky-600 uppercase">
              <HelpCircle className="h-3.5 w-3.5" />
              {t("Trung tâm trợ giúp")}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">{t("Giúp đỡ và phản hồi")}</h2>
          </div>
          <button type="button" onClick={closeModal} className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-gg-accent/15">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {FAQ.map((item) => (
            <details key={item.q} className="rounded-2xl border border-slate-200 px-4 py-3">
              <summary className="font-bold text-slate-800 dark:text-slate-100">{item.q}</summary>
              <p className="mt-2 text-sm text-slate-500">{item.a}</p>
            </details>
          ))}
        </div>
        <form onSubmit={submit} className="mt-5">
          <p className="text-sm font-bold text-slate-800 dark:text-white">{t("Gửi phản hồi")}</p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            placeholder={t("Góp ý tính năng, báo lỗi, hoặc ý tưởng mới...")}
            className="mt-2 w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm outline-none dark:bg-gg-input"
          />
          <button
            type="submit"
            disabled={busy}
            className="mt-3 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? t("Đang gửi...") : t("Gửi phản hồi")}
          </button>
        </form>
      </div>
    </div>
  );
}

export default HelpModal;
