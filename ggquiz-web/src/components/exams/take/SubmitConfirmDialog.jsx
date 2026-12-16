import ConfirmDialog from "../../common/ConfirmDialog";
import { unansweredByPage } from "../../../domain/examPages";
import { t } from "../../../i18n";

/**
 * Xác nhận trước khi nộp bài (phòng thi thử và phòng thi thật). Còn câu bỏ trống thì liệt kê theo từng
 * "Phần thi"; bấm một câu là đóng hộp thoại, sang phần chứa câu đó và cuộn tới câu (`onJump`).
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {{ key: string, title: string, indexes: number[] }[]} props.pages  trang của useExamSectionPagination
 * @param {(index: number) => boolean} props.isAnswered  câu thứ `index` (đếm từ 0) đã trả lời chưa
 * @param {number} props.total  tổng số câu
 * @param {boolean} [props.loading]
 * @param {() => void} props.onCancel
 * @param {() => void} props.onConfirm
 * @param {(index: number) => void} props.onJump
 */
function SubmitConfirmDialog({ open, pages, isAnswered, total, loading = false, onCancel, onConfirm, onJump }) {
  const missing = open ? unansweredByPage(pages, isAnswered) : [];
  const missingCount = missing.reduce((sum, entry) => sum + entry.indexes.length, 0);
  const complete = missingCount === 0;
  const grouped = pages.length > 1;

  return (
    <ConfirmDialog
      open={open}
      tone={complete ? "default" : "danger"}
      title={complete ? t("Nộp bài?") : t("Còn {count} câu chưa trả lời", { count: missingCount })}
      message={
        complete
          ? t("Bạn đã trả lời đủ {total}/{total} câu. Sau khi nộp, bạn không sửa được bài làm nữa.", { total })
          : t("Câu bỏ trống sẽ không được tính điểm. Bấm vào một câu để quay lại làm, hoặc nộp bài ngay bây giờ.")
      }
      cancelLabel={t("Tiếp tục làm bài")}
      confirmLabel={complete ? t("Nộp bài") : t("Vẫn nộp bài")}
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      {complete ? null : (
        <ul className="mt-3 max-h-[min(18rem,40vh)] space-y-2.5 overflow-y-auto pr-1">
          {missing.map((entry) => (
            <li key={entry.key}>
              {grouped ? (
                <p className="mb-1 truncate text-[11px] font-bold tracking-wide text-gg-muted uppercase" title={entry.title}>
                  {t("Phần {number}", { number: entry.pageIndex + 1 })}
                  {entry.title ? ` · ${entry.title}` : ""}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-1.5">
                {entry.indexes.map((index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => onJump(index)}
                    className="cursor-pointer rounded-md border border-gg-border bg-gg-panel px-2.5 py-1 text-xs font-bold text-gg-text transition hover:border-gg-accent hover:text-gg-accent-text"
                  >
                    {t("Câu {number}", { number: index + 1 })}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </ConfirmDialog>
  );
}

export default SubmitConfirmDialog;
