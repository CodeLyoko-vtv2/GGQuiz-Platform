import { useEffect } from "react";
import { holdBgm } from "../utils/bgm";

/** Tạm dừng nhạc nền khi `active` (mặc định: suốt lúc thành phần còn trên màn hình). */
export default function useHoldBgm(active = true) {
  useEffect(() => (active ? holdBgm() : undefined), [active]);
}
