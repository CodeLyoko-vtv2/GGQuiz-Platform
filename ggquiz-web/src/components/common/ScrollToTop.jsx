import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { t } from "../../i18n";

/**
 * Nút cuộn lên đầu trang: hiện khi đã cuộn quá `threshold` px. Trong khung ứng dụng nó đứng trên Siêu thú nổi
 * (`raised`), ở trang công khai thì sát góc phải.
 */
function ScrollToTop({ threshold = 640, raised = false }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setVisible(window.scrollY > threshold));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [threshold]);

  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  return (
    <button
      type="button"
      data-sfx="hover"
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
      className="gg-scrolltop gg-tool"
      data-visible={visible || undefined}
      data-raised={raised || undefined}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      title={t("Lên đầu trang")}
      aria-label={t("Lên đầu trang")}
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}

export default ScrollToTop;
