// Theo dõi một đơn nạp bằng chuyển khoản VietQR (gắn key = mã đơn ở nơi dùng): hỏi máy chủ mỗi 3 giây, tự dừng khi đơn có kết quả cuối,
// khi đóng hộp thoại hay rời trang (cleanup). Không hỏi chồng nhau: lần sau chỉ hẹn khi lần trước đã xong.
import { useEffect, useState } from "react";
import { getTopUpOrder } from "../api/paymentApi";
import { TOP_UP_POLL_MS, isFinalTopUpStatus } from "../domain/topUpOrder";

export default function useTopUpOrder(initialOrder) {
  const [order, setOrder] = useState(initialOrder);
  const orderCode = initialOrder.orderCode;
  const finished = isFinalTopUpStatus(initialOrder.status);

  useEffect(() => {
    if (finished) return undefined;
    let stopped = false;
    let timer = null;
    const tick = async () => {
      let next = null;
      try {
        next = (await getTopUpOrder(orderCode)).order;
        if (!stopped) setOrder(next);
      } catch (failure) {
        // Đơn không còn (404) hoặc phiên hết hạn (401) thì hỏi nữa cũng vô ích; lỗi mạng thì thử lại ở nhịp sau
        const status = failure.response?.status;
        if (status === 401 || status === 404) return;
      }
      if (stopped || (next && isFinalTopUpStatus(next.status))) return;
      timer = window.setTimeout(tick, TOP_UP_POLL_MS);
    };
    timer = window.setTimeout(tick, TOP_UP_POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [orderCode, finished]);

  return order;
}
