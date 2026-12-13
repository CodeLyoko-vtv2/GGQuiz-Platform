import { t } from "../i18n";

// Kho khóa/giá trị nhỏ trên IndexedDB cho bản nháp và bản ghi âm bài Nói.
// Không dùng localStorage vì ảnh, file nghe và bản ghi dạng data URL dễ vượt hạn mức khoảng 5MB.

const DB_NAME = "ggquiz-local";
const STORE = "kv";
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error(t("Trình duyệt không hỗ trợ IndexedDB")));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        const db = request.result;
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
    // Mở lỗi thì lần gọi sau thử lại
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

async function run(mode, operate) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = operate(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error || new Error(t("Không ghi được dữ liệu")));
    tx.onabort = () => reject(tx.error || new Error(t("Không ghi được dữ liệu")));
  });
}

export function dbGet(key) {
  return run("readonly", (store) => store.get(key));
}

export function dbSet(key, value) {
  return run("readwrite", (store) => store.put(value, key));
}

export function dbDelete(key) {
  return run("readwrite", (store) => store.delete(key));
}
