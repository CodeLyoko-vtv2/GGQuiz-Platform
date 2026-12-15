// Theo dõi một đơn nạp GGCoin: tải ngay rồi hỏi lại mỗi 2 giây đến khi đơn có kết quả (tối đa ~3 phút),
// vì GGCoin chỉ được cộng khi webhook của cổng tới máy chủ.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "../api/client";
import { getPaymentOrder } from "../api/paymentApi";
import { isFinalStatus } from "../domain/payment";

const POLL_MS = 2000;
const MAX_POLLS = 90;

export default function usePaymentOrder(orderCode, { poll = true } = {}) {
  const [state, setState] = useState({ order: null, simulate: false, error: "" });
  const polls = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const data = await getPaymentOrder(orderCode);
      setState({ order: data.order, simulate: data.simulate, error: "" });
      return data.order;
    } catch (error) {
      setState((current) => ({ ...current, error: getApiErrorMessage(error) }));
      return null;
    }
  }, [orderCode]);

  useEffect(() => {
    if (!orderCode) return undefined;
    let timer = null;
    let stopped = false;
    polls.current = 0;
    const tick = async () => {
      const order = await refresh();
      polls.current += 1;
      if (stopped || !poll || (order && isFinalStatus(order.status)) || polls.current >= MAX_POLLS) return;
      timer = window.setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [orderCode, poll, refresh]);

  const setOrder = useCallback((order) => setState((current) => ({ ...current, order })), []);
  return { ...state, setOrder, refresh };
}
