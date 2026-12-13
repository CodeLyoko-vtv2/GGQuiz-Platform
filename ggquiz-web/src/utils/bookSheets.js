/**
 * Quy đổi giữa trang PDF (đếm từ 1) và tờ của sách lật (đếm từ 0).
 *
 * Mở đôi thì tờ đầu đứng riêng làm bìa trước, sau đó ghép từng cặp. Tổng số trang lẻ sẽ khiến trang
 * cuối bị ghép với trang áp chót, nên chèn một tờ lót (mặt trong bìa sau) ngay trước nó để nó đóng
 * lại thành bìa sau. Tờ lót không phải trang PDF: mọi số trang bên ngoài cuốn sách vẫn là 1..numPages.
 * Xem một trang thì không cần tờ lót.
 */
export function needsLining(numPages, spread) {
  return spread && numPages > 1 && numPages % 2 === 1;
}

export function sheetOfPage(page, numPages, spread) {
  return needsLining(numPages, spread) && page === numPages ? numPages : page - 1;
}

/** Trang PDF ở tờ `sheet`. Tờ lót luôn nằm bên phải nên không bao giờ là tờ được hỏi tới. */
export function pageOfSheet(sheet, numPages) {
  return Math.min(sheet + 1, numPages);
}
