import { useEffect, useRef } from "react";

/**
 * Dải chọn cuộn ngang: đưa mục đang chọn (aria-current) vào tầm nhìn, kể cả khi mở thẳng từ
 * một liên kết. `key` đổi khi mục chọn đổi hoặc danh sách vừa tải xong.
 */
export default function useRevealCurrent(key) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [key]);
  return ref;
}
