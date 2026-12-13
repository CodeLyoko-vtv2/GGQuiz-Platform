// Thiết lập trận nhớ trên trình duyệt: độ khó và hỗ trợ gõ dùng chung; "hiện gì gõ gì" theo bộ thẻ.
import { DIFFICULTIES } from "../../../domain/windBlade/config";
import { normalizeChoice } from "../../../domain/windBlade/vocabulary";

const SHARED_KEY = "gg_wind_blade_setup";
const choiceKey = (setId) => `gg_wind_blade_choice_${setId}`;
export const ASSISTS = ["caseSensitive", "noAccents", "speak", "showWord"];

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || {};
  } catch {
    return {};
  }
};

export function loadSetup(setId, targets) {
  const shared = read(SHARED_KEY);
  return {
    difficulty: Object.hasOwn(DIFFICULTIES, shared.difficulty) ? shared.difficulty : "diamond",
    ...Object.fromEntries(ASSISTS.map((key) => [key, shared[key] === true])),
    choice: normalizeChoice(read(choiceKey(setId)), targets),
  };
}

export function saveSetup(setId, { choice, ...shared }) {
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify(shared));
    localStorage.setItem(choiceKey(setId), JSON.stringify(choice));
  } catch (error) {
    console.warn("Không lưu được thiết lập trận đấu:", error);
  }
}
