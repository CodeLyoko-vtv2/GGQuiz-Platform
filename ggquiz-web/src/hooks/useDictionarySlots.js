// Ba ô ngôn ngữ nhanh mỗi phía của Từ điển, ghi nhớ trong localStorage
import { useState } from "react";
import toast from "react-hot-toast";
import { ALL_LANGUAGES, DETECT_LANG, resolveBrowserLanguage } from "../data/languages";
import { t } from "../i18n";

export const SLOT_COUNT = 3;
const AUTO = DETECT_LANG.code;
const STORAGE_KEY = "gg_dictionary_slots";

export const isDictionaryLanguage = (code) => ALL_LANGUAGES.some((item) => item.code === code);

const emptySlots = () => Array(SLOT_COUNT).fill(null);

/** Lần đầu: ô 1 phía nguồn là ngôn ngữ trình duyệt, mọi ô còn lại để người dùng tự chọn. */
function firstVisit() {
  const [, ...rest] = emptySlots();
  return {
    source: { slots: [resolveBrowserLanguage("vi"), ...rest], active: 0 },
    target: { slots: emptySlots(), active: null },
  };
}

// Dữ liệu đã lưu có thể bị sửa tay hoặc từ bản khác: bỏ mã lạ và mã trùng
function cleanSlots(slots) {
  const seen = new Set();
  return emptySlots().map((_, i) => {
    const code = slots?.[i];
    if (!isDictionaryLanguage(code) || seen.has(code)) return null;
    seen.add(code);
    return code;
  });
}

function cleanSide(side, { allowAuto }) {
  const slots = cleanSlots(side?.slots);
  if (allowAuto && side?.active === AUTO) return { slots, active: AUTO };
  if (slots[side?.active]) return { slots, active: side.active };
  const first = slots.findIndex(Boolean);
  if (first >= 0) return { slots, active: first };
  return { slots, active: allowAuto ? AUTO : null };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return firstVisit();
    return {
      source: cleanSide(saved.source, { allowAuto: true }),
      target: cleanSide(saved.target, { allowAuto: false }),
    };
  } catch {
    return firstVisit();
  }
}

function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Không lưu được ngôn ngữ của Từ điển:", error);
    toast.error(t("Trình duyệt không cho lưu nên lựa chọn ngôn ngữ sẽ mất khi tải lại trang."), {
      id: "dictionary-slots",
    });
  }
}

/** Gán ngôn ngữ vào ô `index`. Ngôn ngữ đang ở ô khác thì hai ô đổi chỗ, không trùng nhau. */
function assignSlot(side, index, code) {
  const other = side.slots.indexOf(code);
  // Ô đang trống mà ngôn ngữ đã có sẵn ở ô khác: chỉ cần chọn ô đó
  if (other >= 0 && other !== index && !side.slots[index]) return { ...side, active: other };
  const slots = side.slots.map((value, i) => {
    if (i === index) return code;
    return i === other ? side.slots[index] : value;
  });
  return { slots, active: index };
}

/** Đưa `code` vào dùng: chọn ô đang có, nếu không thì điền ô trống, hết chỗ thì thay ô đang chọn. */
function activateCode(side, code) {
  const existing = side.slots.indexOf(code);
  if (existing >= 0) return { ...side, active: existing };
  const empty = side.slots.indexOf(null);
  const index = empty >= 0 ? empty : Number.isInteger(side.active) ? side.active : 0;
  return assignSlot(side, index, code);
}

export default function useDictionarySlots() {
  const [state, setState] = useState(load);

  const update = (changes) => {
    const next = { ...state, ...changes };
    setState(next);
    save(next);
  };

  const { source, target } = state;
  return {
    source,
    target,
    sourceLang: source.active === AUTO ? AUTO : source.slots[source.active] || AUTO,
    // "" khi người dùng chưa chọn ngôn ngữ đích
    targetLang: target.slots[target.active] || "",
    selectSource: (active) => update({ source: { ...source, active } }),
    selectTarget: (active) => update({ target: { ...target, active } }),
    assignSource: (index, code) => update({ source: assignSlot(source, index, code) }),
    assignTarget: (index, code) => update({ target: assignSlot(target, index, code) }),
    /** Hoán đổi: đặt cặp ngôn ngữ mới cho cả hai phía cùng lúc. */
    exchange: (nextSource, nextTarget) =>
      update({ source: activateCode(source, nextSource), target: activateCode(target, nextTarget) }),
  };
}
