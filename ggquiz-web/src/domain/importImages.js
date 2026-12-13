/**
 * Ghép ảnh tải từ máy vào các ô của bảng "Xem trước" (hàm thuần túy).
 * Ô = (dòng thẻ, `slot`): slot là TERM_SLOT hoặc số cột định nghĩa (0..3).
 * Kết quả ghép là `placement`: { [cellKey]: imageId }.
 */
import { splitPartOfSpeech } from "./cardHand";

export const TERM_SLOT = "term";

/** Cột đích của cách ghép theo thứ tự: mỗi ảnh cho một dòng, gắn cùng lúc vào mọi ô đích của dòng đó. */
export const TARGET_TERM = "term";
export const TARGET_DEFINITIONS = "definitions";
export const TARGET_BOTH = "both";

export const cellKey = (row, slot) => `${row}:${slot}`;
const definitionSlots = (columns) => Array.from({ length: columns }, (_, i) => i);
export const slotsOf = (columns) => [TERM_SLOT, ...definitionSlots(columns)];

export function targetSlots(target, columns) {
  if (target === TARGET_TERM) return [TERM_SLOT];
  return target === TARGET_BOTH ? slotsOf(columns) : definitionSlots(columns);
}

/** Các ô đích cùng dòng với ô `cell`. */
export function groupOf(cell, target, columns) {
  const [row] = cell.split(":");
  return targetSlots(target, columns).map((slot) => cellKey(row, slot));
}

/** "1, 2, 10" thay vì "1, 10, 2". */
export const sortByName = (images) =>
  [...images].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));

/**
 * Ghép theo thứ tự tên tệp. `taken` là phần đã ghép, được giữ nguyên; chỉ dòng mà mọi ô đích
 * còn trống mới nhận thêm ảnh.
 */
export function assignInOrder(images, rowCount, columns, target, taken = {}) {
  const used = new Set(Object.values(taken));
  const queue = sortByName(images).filter((image) => !used.has(image.id));
  const slots = targetSlots(target, columns);
  const freeRows = Array.from({ length: rowCount }, (_, row) => row).filter((row) =>
    slots.every((slot) => !taken[cellKey(row, slot)])
  );
  const placement = { ...taken };
  freeRows.slice(0, queue.length).forEach((row, i) => {
    slots.forEach((slot) => {
      placement[cellKey(row, slot)] = queue[i].id;
    });
  });
  return placement;
}

/* ---------- Khớp theo tên tệp ---------- */

// Chữ Hán, Kana, Hangul, Thái viết liền không cách nên so bằng chuỗi con thay vì nguyên từ
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{sc=Thai}]/u;

/** Chữ thường, bỏ dấu kiểu Latin ("Gia đình" -> "gia dinh"), ký tự không phải chữ số thành một dấu cách. */
export function matchKey(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

/** Tên tệp bỏ đuôi, thêm bản bỏ số thứ tự đầu / cuối ("01_apple", "apple (2)"). */
function fileKeys(name) {
  const key = matchKey(name.replace(/\.[a-z0-9]+$/i, ""));
  const bare = key.replace(/^(\d+ )+|( \d+)+$/g, "").trim();
  return [...new Set([key, bare].filter(Boolean))];
}

/** Từ khóa của một ô: cả nội dung và từng nghĩa ngăn bởi dấu phẩy, chấm phẩy, gạch chéo. */
function cellKeywords(text) {
  const plain = splitPartOfSpeech(text).text.replace(/[(（[].*?[)）\]]/g, " ");
  return [...new Set([text, plain, ...plain.split(/[,;/|、，；]/)].map(matchKey).filter(Boolean))];
}

/** `part` nằm trong `whole` như một cụm nguyên từ (chữ viết liền thì là chuỗi con, từ 2 ký tự). */
function contains(whole, part) {
  if (part.length < 2 || /^[\d ]+$/.test(part)) return false;
  return UNSPACED.test(part) ? whole.includes(part) : ` ${whole} `.includes(` ${part} `);
}

/** Điểm khớp: 3 trùng hẳn, 2 tên tệp chứa từ khóa, 1 từ khóa chứa tên tệp, 0 không khớp. */
function scoreOf(file, keyword) {
  if (file === keyword) return 3;
  if (contains(file, keyword)) return 2;
  return contains(keyword, file) ? 1 : 0;
}

/** Cặp khớp tốt nhất giữa các tên của một tệp và các từ khóa của một ô, hoặc null. */
function bestMatch(names, keywords) {
  let best = null;
  names.forEach((file) =>
    keywords.forEach((keyword) => {
      const score = scoreOf(file, keyword);
      const length = Math.min(file.length, keyword.length);
      if (score && (!best || score > best.score || (score === best.score && length > best.length))) {
        best = { score, length };
      }
    })
  );
  return best;
}

/**
 * Ảnh có tên trùng / chứa thuật ngữ hay định nghĩa của dòng nào thì vào đúng ô đó.
 * `rows`: [{ term, definitions }]. Cặp khớp chặt hơn (rồi từ khóa dài hơn) được ghép trước.
 */
export function assignByName(images, rows, columns, taken = {}) {
  const used = new Set(Object.values(taken));
  const cells = rows.flatMap((row, index) =>
    slotsOf(columns).map((slot) => ({
      key: cellKey(index, slot),
      keywords: cellKeywords(slot === TERM_SLOT ? row.term : row.definitions[slot]),
    }))
  );

  const candidates = [];
  sortByName(images)
    .filter((image) => !used.has(image.id))
    .forEach((image) => {
      const names = fileKeys(image.name);
      cells.forEach(({ key, keywords }) => {
        const best = bestMatch(names, keywords);
        if (best) candidates.push({ id: image.id, key, ...best });
      });
    });

  // sort ổn định: cùng điểm thì giữ thứ tự tên tệp, rồi thứ tự dòng và cột
  candidates.sort((a, b) => b.score - a.score || b.length - a.length);

  const placement = { ...taken };
  candidates.forEach(({ id, key }) => {
    if (used.has(id) || placement[key]) return;
    placement[key] = id;
    used.add(id);
  });
  return placement;
}

/** Bỏ những ô không còn tồn tại (bớt dòng, bớt cột) hoặc trỏ tới ảnh đã xóa. */
export function prunePlacement(placement, images, rowCount, columns) {
  const valid = new Set(
    Array.from({ length: rowCount }, (_, row) => slotsOf(columns).map((slot) => cellKey(row, slot))).flat()
  );
  const known = new Set(images.map((image) => image.id));
  return Object.fromEntries(Object.entries(placement).filter(([key, id]) => valid.has(key) && known.has(id)));
}

/**
 * Đặt một ảnh đang chờ (từ khay hoặc vừa tải lên) vào ô `to`; nếu ô nằm trong `group` thì lấp luôn
 * các ô còn trống của nhóm. Không ô nào khác bị ghi đè.
 */
export function placeImage(placement, imageId, to, group = []) {
  const next = { ...placement, [to]: imageId };
  if (group.includes(to)) {
    group.forEach((key) => {
      next[key] ||= imageId;
    });
  }
  return next;
}

/** Chuyển ảnh đang ở ô `from` sang ô `to`; ô đó đang có ảnh khác thì hai ảnh đổi chỗ. */
export function moveImage(placement, from, to) {
  const imageId = placement[from];
  if (!imageId || from === to || placement[to] === imageId) return placement;
  const next = { ...placement, [to]: imageId };
  if (placement[to]) next[from] = placement[to];
  else delete next[from];
  return next;
}
