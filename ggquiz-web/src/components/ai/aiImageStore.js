import { t } from "../../i18n";

// Kho ảnh gốc của các tin nhắn Siêu thú hộ mệnh, nằm ngay trong trình duyệt (IndexedDB).
//
// Lịch sử trò chuyện lưu ở localStorage (khoảng 5MB) nên chỉ giữ được chữ và ảnh thu nhỏ.
// Ảnh đủ nét được cất ở đây, gắn với tin nhắn qua `imageKey`, để sau khi tải lại trang vẫn
// phóng to được đúng như lúc vừa gửi. Không dùng máy chủ nên không phụ thuộc backend.

const DB_NAME = "ggquiz-ai-images";
const STORE = "images";
// Ảnh vừa lưu có thể chưa kịp có mặt trong lịch sử đã ghi xuống localStorage: không dọn sớm
const PRUNE_MIN_AGE_MS = 10 * 60 * 1000;

// Dự phòng khi IndexedDB không dùng được (bị chặn, hết dung lượng): ảnh vẫn xem được đến lúc tải lại trang
const fallback = new Map();
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error(t("Trình duyệt không hỗ trợ IndexedDB")));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { keyPath: "key" });
      };
      request.onsuccess = () => {
        const db = request.result;
        // Kết nối bị đóng (tab khác nâng cấp, trình duyệt thu hồi): lần sau mở lại từ đầu
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error(t("Không mở được IndexedDB")));
      request.onblocked = () => reject(new Error(t("IndexedDB đang bị chặn")));
    });
    // Mở lỗi thì lần gọi sau thử lại thay vì giữ mãi kết quả lỗi
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error(t("Giao dịch IndexedDB bị hủy")));
  });
}

/** Cất ảnh `blob` theo `key`. Trả về true nếu đã ghi bền vào IndexedDB. */
export async function saveChatImage(key, blob) {
  if (!key || !(blob instanceof Blob)) return false;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ key, blob, savedAt: Date.now() });
    await transactionDone(tx);
    fallback.delete(key);
    return true;
  } catch (error) {
    console.warn("Không lưu được ảnh gốc vào trình duyệt, chỉ giữ tạm trong phiên này:", error);
    fallback.set(key, blob);
    return false;
  }
}

/** Lấy ảnh đã cất; null nếu không còn. */
export async function loadChatImage(key) {
  if (!key) return null;
  if (fallback.has(key)) return fallback.get(key);
  try {
    const db = await openDb();
    const record = await requestResult(db.transaction(STORE, "readonly").objectStore(STORE).get(key));
    return record?.blob instanceof Blob ? record.blob : null;
  } catch (error) {
    console.warn("Không đọc được ảnh gốc từ trình duyệt:", error);
    return null;
  }
}

/**
 * Mở ảnh đã cất để hiển thị: `url` dùng cho thẻ img, gọi `revoke()` khi xem xong để nhả bộ nhớ.
 * Trả về null nếu ảnh không còn.
 */
export async function openChatImage(key) {
  const blob = await loadChatImage(key);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  return { url, revoke: () => URL.revokeObjectURL(url) };
}

/** Xóa các ảnh theo khóa (khi xóa cuộc trò chuyện). */
export async function deleteChatImages(keys) {
  const list = (Array.isArray(keys) ? keys : []).filter(Boolean);
  if (list.length === 0) return;
  list.forEach((key) => fallback.delete(key));
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    list.forEach((key) => store.delete(key));
    await transactionDone(tx);
  } catch (error) {
    console.warn("Không xóa được ảnh gốc khỏi trình duyệt:", error);
  }
}

/**
 * Dọn ảnh mồ côi: ảnh của cuộc trò chuyện đã bị xóa hoặc bị cắt khỏi lịch sử (chỉ giữ 20 phiên,
 * 40 tin mỗi phiên). `liveKeys` là các khóa lịch sử còn tham chiếu tới.
 */
export async function pruneChatImages(liveKeys) {
  const live = new Set(liveKeys);
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error(t("Giao dịch IndexedDB bị hủy")));
      const cutoff = Date.now() - PRUNE_MIN_AGE_MS;
      const keysRequest = store.getAllKeys();
      keysRequest.onsuccess = () => {
        for (const key of keysRequest.result) {
          if (live.has(key)) continue;
          const recordRequest = store.get(key);
          recordRequest.onsuccess = () => {
            if (!(recordRequest.result?.savedAt > cutoff)) store.delete(key);
          };
        }
      };
    });
  } catch (error) {
    console.warn("Không dọn được ảnh cũ trong trình duyệt:", error);
  }
}
