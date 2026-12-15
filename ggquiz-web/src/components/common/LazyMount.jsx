// Gắn một hộp thoại tải lười (React.lazy) chỉ từ lần đầu nó được mở, rồi giữ nguyên để lần sau mở ngay.
// Hộp thoại tự quyết định lúc ẩn (như trước), nên đây chỉ hoãn việc tải mã của nó khỏi lần tải trang đầu.
import { Suspense, useState } from "react";
import ThematicLoader from "./ThematicLoader";

/** Màn chờ lúc mã hộp thoại đang tải: nền mờ và hiệu ứng chờ theo phong cách. */
export function DialogFallback() {
  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-950/40">
      <ThematicLoader size="section" />
    </div>
  );
}

function LazyMount({ active, fallback = <DialogFallback />, children }) {
  const [opened, setOpened] = useState(Boolean(active));
  // Cập nhật trạng thái ngay lúc render (mẫu "trạng thái theo prop" của React): không cần effect
  if (active && !opened) setOpened(true);
  if (!opened) return null;
  return <Suspense fallback={active ? fallback : null}>{children}</Suspense>;
}

export default LazyMount;
