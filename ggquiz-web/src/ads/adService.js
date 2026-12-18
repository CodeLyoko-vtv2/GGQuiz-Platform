// Điều phối hiển thị: hỏi luật ở trình duyệt (VIP, giãn cách), rồi hỏi máy chủ (nơi quyết định cuối cùng về VIP
// / không quảng cáo), lấy quảng cáo từ nhà cung cấp và nhớ lần hiện gần nhất.
import { getStoredUser } from "../api/client";
import { getAdDecision } from "../api/economyApi";
import { AD_CONFIG } from "./adConfig";
import { isPersonalizedAllowed } from "./adConsent";
import { canShowAd, isAdFree } from "./adPolicy";
import { adProvider } from "./providers";

const LAST_KEY = "gg_ad_last";
const DECISION_TIMEOUT_MS = 1500;

export function markAdShown() {
  localStorage.setItem(LAST_KEY, String(Date.now()));
}

/**
 * Máy chủ có cho hiện quảng cáo ở vị trí này không. Lỗi mạng hay chậm quá thì theo luật ở trình duyệt,
 * để người học không phải chờ.
 */
async function serverAllows(placement) {
  try {
    const decision = await Promise.race([
      getAdDecision(placement),
      new Promise((resolve) => setTimeout(() => resolve(null), DECISION_TIMEOUT_MS)),
    ]);
    return decision ? decision.show !== false : true;
  } catch {
    return true;
  }
}

/** Quảng cáo cần hiện ở vị trí này, hoặc null (VIP, chưa đủ giãn cách, máy chủ từ chối, nhà cung cấp không có). */
export async function requestAd(placement) {
  const allowed = canShowAd({
    adFree: isAdFree(getStoredUser()),
    now: Date.now(),
    lastShownAt: Number(localStorage.getItem(LAST_KEY)) || 0,
    minGapMs: AD_CONFIG.minGapMs,
  });
  if (!allowed || !(await serverAllows(placement))) return null;
  try {
    const ad = await adProvider.load(placement, { personalized: isPersonalizedAllowed() });
    if (ad) markAdShown();
    return ad;
  } catch {
    // Quảng cáo lỗi thì người học đi tiếp như không có
    return null;
  }
}
