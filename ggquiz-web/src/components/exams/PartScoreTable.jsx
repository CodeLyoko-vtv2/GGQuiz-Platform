import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";

/** Bảng điểm từng Phần thi (thang 10) và điểm tổng kết, từ kết quả của bộ máy tính điểm. */
function PartScoreTable({ result }) {
  const parts = result?.parts || [];
  if (!parts.length) return null;

  // Phần không có loại câu nào thì ghi "—" thay vì 0 điểm cho khỏi hiểu lầm
  const has = (partIndex, manual) =>
    Object.values(result.questions || {}).some(
      (item) => item.partIndex === partIndex && item.isManual === manual
    );

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
      <table className="w-full min-w-[26rem] text-sm">
        <caption className="sr-only">{t("Bảng điểm từng phần thi")}</caption>
        <thead>
          <tr className="border-b border-gray-200 text-xs font-bold tracking-wide text-slate-500 uppercase">
            <th scope="col" className="px-4 py-3 text-left">{t("Phần thi")}</th>
            <th scope="col" className="px-3 py-3 text-right">{t("Trắc nghiệm")}</th>
            <th scope="col" className="px-3 py-3 text-right">{t("Tự luận")}</th>
            <th scope="col" className="px-4 py-3 text-right">{t("Điểm /10")}</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((part) => (
            <tr key={part.key} className="border-b border-gray-100">
              <th scope="row" className="px-4 py-3 text-left font-semibold [overflow-wrap:anywhere] text-gray-900">
                {part.title}
              </th>
              <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                {has(part.index, false) ? formatPoints(part.autoScore) : "—"}
              </td>
              <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                {has(part.index, true) ? formatPoints(part.manualScore) : "—"}
              </td>
              <td className="px-4 py-3 text-right font-bold tabular-nums text-gray-900">
                {formatPoints(part.score)}
                {part.pendingCount ? (
                  <span className="block text-xs font-semibold text-amber-600">
                    {t("Còn {pendingCount} câu chờ chấm", { pendingCount: part.pendingCount })}
                  </span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3} className="px-4 py-3 text-left font-bold text-gray-900">
              {t("Điểm tổng kết")}
              <span className="ml-1 text-xs font-medium text-slate-500">
                {t("(trung bình cộng {length} phần)", { length: parts.length })}
              </span>
            </th>
            <td className="px-4 py-3 text-right text-lg font-black tabular-nums text-purple-700">
              {formatPoints(result.total)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default PartScoreTable;
