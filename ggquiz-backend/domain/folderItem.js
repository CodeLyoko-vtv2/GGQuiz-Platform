// Luật của các chặng trong hành trang (thư mục). Thuần túy, không đọc ghi cơ sở dữ liệu.
const { HttpError } = require("../services/httpError");

/**
 * Loại chặng -> nguồn nội dung của nó. SET_GAME mượn quyền xem của bộ thẻ.
 * Thêm một loại chặng mới: khai ở đây, rồi thêm nguồn tương ứng vào `visibleFolderItems`
 * (services/visibility.js) và `loadContents` + `PRESENTERS` (services/folderService.js).
 */
const CONTENT_SOURCE = {
  STUDY_SET: "studySet",
  SET_GAME: "studySet",
  EXAM: "exam",
  BOOKSHELF: "bookshelf",
  TEXTBOOK: "textbook",
};

// Trùng với mã trò chơi ở web (components/games/setGames.js). Chặng trang bị một trò đã gỡ vẫn còn
// trong cơ sở dữ liệu nhưng không hiện ra (services/visibility.js).
const SET_GAMES = new Set(["flashcards", "bang-bang", "valorant-listen", "wind-blade", "magic-duel"]);

// Trùng với mã mẫu balo ở web (domain/backpack.js)
const BACKPACKS = new Set(["classic", "forest", "azure", "ember"]);

const MAX_PAGE = 5000;

/** Mẫu balo hợp lệ; không gửi thì undefined (giữ nguyên). */
function readBackpack(raw) {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const value = String(raw);
  if (!BACKPACKS.has(value)) throw new HttpError(400, "Mẫu balo không hợp lệ");
  return value;
}

function readPage(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    throw new HttpError(400, "Số trang không hợp lệ");
  }
  return page;
}

/**
 * Phạm vi trang của một chặng sách. Để trống cả hai là cả cuốn (null, null);
 * chỉ nhập một đầu thì đầu kia là đầu hoặc cuối sách. `totalPages` = 0 là chưa biết.
 */
function readPageRange(body, totalPages = 0) {
  const from = readPage(body?.pageFrom);
  const to = readPage(body?.pageTo);
  if (from === null && to === null) return { pageFrom: null, pageTo: null };
  const pageFrom = from ?? 1;
  const pageTo = to ?? (totalPages || null);
  if (totalPages && (pageFrom > totalPages || pageTo > totalPages)) {
    throw new HttpError(400, `Cuốn sách chỉ có ${totalPages} trang`);
  }
  if (pageTo !== null && pageTo < pageFrom) {
    throw new HttpError(400, "Trang kết thúc phải lớn hơn hoặc bằng trang bắt đầu");
  }
  return { pageFrom, pageTo };
}

/** Loại và mã học liệu của một yêu cầu trang bị; `gameId` chỉ có nghĩa với SET_GAME. */
function readStage(body) {
  const itemType = String(body?.itemType || "").trim().toUpperCase();
  const refId = Number(body?.refId);
  if (!Object.hasOwn(CONTENT_SOURCE, itemType) || !Number.isInteger(refId) || refId <= 0) {
    throw new HttpError(400, "Học liệu không hợp lệ");
  }
  const gameId = itemType === "SET_GAME" ? String(body?.gameId || "") : "";
  if (itemType === "SET_GAME" && !SET_GAMES.has(gameId)) {
    throw new HttpError(400, "Vui lòng chọn một trò chơi");
  }
  return { itemType, refId, gameId };
}

const variantOf = ({ itemType, gameId, pageFrom, pageTo }) => {
  if (itemType === "SET_GAME") return gameId;
  if (itemType === "TEXTBOOK" && pageFrom !== null) return `${pageFrom}-${pageTo ?? ""}`;
  return "";
};

/**
 * Thứ tự mới của mọi chặng khi người dùng sắp lại các chặng họ nhìn thấy: chặng không được liệt kê
 * (học liệu đang bị ẩn) đứng nguyên chỗ, các chặng còn lại điền vào những chỗ trống theo thứ tự mới.
 */
function applyOrder(currentIds, orderedIds) {
  const known = new Set(currentIds);
  const moved = [...new Set(orderedIds)].filter((id) => known.has(id));
  const movedSet = new Set(moved);
  let next = 0;
  return currentIds.map((id) => (movedSet.has(id) ? moved[next++] : id));
}

module.exports = {
  CONTENT_SOURCE,
  SET_GAMES,
  BACKPACKS,
  readBackpack,
  readPageRange,
  readStage,
  variantOf,
  applyOrder,
};
