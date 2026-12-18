import { useCallback, useEffect, useRef, useState } from "react";
import { markAdShown, requestAd } from "./adService";

/**
 * Quảng cáo nằm trong một khung của trang (không phủ cả màn hình). `due` chuyển true lần đầu thì hỏi,
 * mỗi lần gắn trang chỉ hỏi một lần. Trả về { ad, close }.
 */
export default function useInlineAd(placement, due) {
  const [ad, setAd] = useState(null);
  const asked = useRef(false);

  useEffect(() => {
    if (!due || asked.current) return;
    asked.current = true;
    requestAd(placement).then(setAd);
  }, [due, placement]);

  const close = useCallback(() => {
    markAdShown();
    setAd(null);
  }, []);

  return { ad, close };
}
