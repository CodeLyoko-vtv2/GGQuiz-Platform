import { useState } from "react";
import { ChevronDown, ChevronUp, MessageSquareWarning, Send } from "lucide-react";
import { APPEAL_REASON_MAX } from "../../domain/appealDraft";
import { t } from "../../i18n";

/**
 * Thanh tổng hợp đơn phúc khảo nháp, dính ở cạnh dưới trang Kết quả thi: số câu đã chọn, lý do chung
 * toàn bài (tùy chọn) và nút gửi một lần duy nhất.
 */
function AppealDraftBar({ count, numbers = [], overall, onOverall, canSubmit, sending, onSubmit }) {
  const [expanded, setExpanded] = useState(Boolean(overall));

  return (
    <section
      aria-label={t("Đơn phúc khảo")}
      className="gg-dialog sticky bottom-3 z-20 mt-6 border border-gg-border p-4 shadow-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-sm font-extrabold">
            <MessageSquareWarning className="h-4 w-4 text-gg-accent" />
            {t("Đơn phúc khảo: {count} câu", { count })}
          </p>
          <p className="mt-0.5 text-xs text-gg-muted">
            {count
              ? t("Các câu đã chọn: {numbers}", { numbers: numbers.join(", ") })
              : t("Bấm “Đề nghị phúc khảo câu này” ở từng câu để thêm vào đơn. Đơn chỉ được gửi một lần.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className="gg-tool inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {overall.trim() ? t("Sửa lý do chung") : t("Thêm lý do chung toàn bài")}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit || sending}
            className="gg-btn-primary px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            {sending ? t("Đang gửi...") : t("Gửi yêu cầu phúc khảo (1 lần duy nhất)")}
          </button>
        </div>
      </div>
      {expanded ? (
        <label className="mt-3 block">
          <span className="mb-1 block text-xs font-bold text-gg-muted">{t("Lý do chung toàn bài (không bắt buộc)")}</span>
          <textarea
            value={overall}
            onChange={(event) => onOverall(event.target.value)}
            maxLength={APPEAL_REASON_MAX}
            rows={3}
            placeholder={t("Ví dụ: đề nghị xem lại cách chấm phần tự luận...")}
            className="w-full resize-y border border-gg-border bg-gg-input px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <span className="mt-0.5 block text-right text-xs text-gg-muted tabular-nums">
            {overall.length}/{APPEAL_REASON_MAX}
          </span>
        </label>
      ) : null}
    </section>
  );
}

export default AppealDraftBar;
