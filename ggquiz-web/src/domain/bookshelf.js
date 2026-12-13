/** Kệ sách của Ngục cổ ngữ (hàm thuần túy). */
import { t } from "../i18n";

// Kệ ảo gom sách đã công bố nhưng chưa xếp vào kệ nào
export const UNSHELVED_ID = "other";

export const shelfPath = (shelfId) => `/curriculum/shelves/${shelfId ?? UNSHELVED_ID}`;

/** Danh sách kệ để hiển thị: kệ của quản trị viên, thêm "Sách chưa xếp kệ" nếu còn sách lẻ. */
export function libraryShelves({ shelves = [], unshelved = [] } = {}) {
  const list = shelves.map((shelf) => ({ ...shelf, id: String(shelf.id) }));
  if (unshelved.length) {
    list.push({
      id: UNSHELVED_ID,
      title: t("Sách chưa xếp kệ"),
      description: t("Những cuốn sách điện tử đang chờ được xếp lên kệ."),
      thumbnailUrl: null,
      books: unshelved,
      bookCount: unshelved.length,
    });
  }
  return list;
}
