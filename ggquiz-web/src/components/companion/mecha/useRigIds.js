import { useId } from "react";

/** Mã gradient riêng cho mỗi hình (nhiều rig trên cùng trang không giẫm id của nhau). */
export default function useRigIds() {
  const uid = `rig${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return { uid, style: { "--rig-sheen": `url(#${uid}s)`, "--rig-lens": `url(#${uid}l)` } };
}
