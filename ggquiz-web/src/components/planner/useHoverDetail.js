import { useCallback, useEffect, useRef } from "react";

const OPEN_DELAY = 120;
// Đang mở khung khác: chờ lâu hơn để con trỏ đi ngang qua sự kiện bên cạnh mà vào khung không bị đổi
const SWITCH_DELAY = 300;
const CLOSE_DELAY = 220;
// Vừa bấm đóng thì sự kiện nằm ngay dưới khung không được bật lại tức thì
const REOPEN_BLOCK = 350;

/** Vị trí thẻ sự kiện theo tọa độ trang, để đặt khung chi tiết bên cạnh. */
export function anchorOf(el) {
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
    left: rect.left + window.scrollX,
    right: rect.right + window.scrollX,
  };
}

/**
 * Mở khung chi tiết khi rê chuột vào sự kiện trên lịch, đóng khi con trỏ rời khỏi cả sự kiện lẫn khung.
 * Mọi hẹn giờ dùng chung một chỗ nên thao tác sau luôn thay thế thao tác đang chờ.
 */
function useHoverDetail(detail, setDetail) {
  const timerRef = useRef(0);
  const blockedUntilRef = useRef(0);
  const draggingRef = useRef(false);
  const openIdRef = useRef(null);
  const openId = detail?.id ?? null;
  useEffect(() => {
    openIdRef.current = openId;
  }, [openId]);

  const cancel = useCallback(() => window.clearTimeout(timerRef.current), []);
  const later = useCallback(
    (action, delay) => {
      cancel();
      timerRef.current = window.setTimeout(action, delay);
    },
    [cancel]
  );

  useEffect(() => cancel, [cancel]);

  const scheduleClose = useCallback(
    () => later(() => setDetail(null), CLOSE_DELAY),
    [later, setDetail]
  );

  const enterEvent = useCallback(
    ({ el, event, jsEvent }) => {
      // Đang giữ chuột (kéo chọn giờ, kéo thả sự kiện) thì không bật khung
      if (draggingRef.current || jsEvent?.buttons) return;
      if (Date.now() < blockedUntilRef.current) return;
      const current = openIdRef.current;
      if (current === event.id) {
        cancel();
        return;
      }
      later(
        () => {
          if (el.isConnected) setDetail({ id: event.id, anchor: anchorOf(el), hover: true });
        },
        current ? SWITCH_DELAY : OPEN_DELAY
      );
    },
    [cancel, later, setDetail]
  );

  const leaveEvent = useCallback(() => {
    if (openIdRef.current) scheduleClose();
    else cancel();
  }, [cancel, scheduleClose]);

  /** Người dùng chủ động đóng (nút X, Esc, bấm ra ngoài). */
  const dismiss = useCallback(() => {
    cancel();
    blockedUntilRef.current = Date.now() + REOPEN_BLOCK;
  }, [cancel]);

  const startDrag = useCallback(() => {
    draggingRef.current = true;
    cancel();
    setDetail(null);
  }, [cancel, setDetail]);

  const stopDrag = useCallback(() => {
    draggingRef.current = false;
  }, []);

  return { enterEvent, leaveEvent, scheduleClose, cancel, dismiss, startDrag, stopDrag };
}

export default useHoverDetail;
