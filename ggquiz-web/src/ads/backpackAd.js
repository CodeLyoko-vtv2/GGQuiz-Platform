import { AD_PLACEMENTS } from "./adConfig";
import { crossesHalf } from "./adPolicy";
import { showInterstitial } from "./interstitial";

const SEEN_KEY = "gg_ad_backpacks";

const readSeen = () => {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** Gọi sau khi một chặng được đánh dấu xong; mỗi hành trang chỉ chen quảng cáo một lần ở mốc một nửa. */
export function adAtBackpackHalf(folderId, items, itemId, completed) {
  if (!crossesHalf(items, itemId, completed)) return;
  const seen = readSeen();
  if (seen.includes(Number(folderId))) return;
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, Number(folderId)].slice(-200)));
  showInterstitial(AD_PLACEMENTS.backpackHalf);
}
