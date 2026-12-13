/** Phạm vi trang cần học của một chặng sách (hàm thuần túy). Máy chủ kiểm tra lại cùng luật. */
import { t } from "../i18n";

/**
 * `from`, `to` là chữ trong ô nhập. Để trống cả hai là cả cuốn (null, null); chỉ một ô thì ô kia là
 * đầu hoặc cuối sách. `totalPages` = 0 là chưa biết số trang. Trả về { from, to, error }.
 */
export function readPageRange(from, to, totalPages = 0) {
  const fail = (error) => ({ from: null, to: null, error });
  if (from === "" && to === "") return { from: null, to: null, error: "" };
  const start = from === "" ? 1 : Number(from);
  const end = to === "" ? totalPages || null : Number(to);
  if (start < 1 || (end !== null && end < 1)) return fail(t("Số trang phải từ 1 trở lên."));
  if (totalPages && (start > totalPages || end > totalPages)) {
    return fail(t("Cuốn sách chỉ có {count} trang.", { count: totalPages }));
  }
  if (end !== null && end < start) return fail(t("Trang kết thúc phải lớn hơn hoặc bằng trang bắt đầu."));
  return { from: start, to: end, error: "" };
}
