import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Check, Copy, Loader2, Lock, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage, isTokenValid } from "../../api/client";

const MAX_RECIPIENTS = 5;
const EMAIL_PATTERN = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/;

const SHARE_TYPES = {
  studyset: { heading: "Chia sẻ học phần này", noun: "học phần", path: "/set" },
  folder: { heading: "Chia sẻ thư mục này", noun: "thư mục", path: "/folder" },
  exam: { heading: "Chia sẻ đề thi này", noun: "đề thi", path: "/exams" },
};

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07z" />
    </svg>
  );
}

function XBrandIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" />
    </svg>
  );
}

const openPopup = (url) => window.open(url, "_blank", "noopener,noreferrer,width=600,height=640");

function ShareDialog({ type, resourceId, title, visibility, onClose }) {
  const { heading, noun, path } = SHARE_TYPES[type];
  const sharePath = `${path}/${resourceId}`;
  const url = `${window.location.origin}${sharePath}`;
  const canEmail = isTokenValid();

  const [emails, setEmails] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null); // { tone: "error" | "success", text }
  const [copied, setCopied] = useState(false);

  const titleId = useId();
  const dialogRef = useRef(null);
  const emailRef = useRef(null);
  const linkRef = useRef(null);
  const copiedTimerRef = useRef(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    const previous = document.activeElement;
    (emailRef.current || linkRef.current)?.focus({ preventScroll: true });
    return () => {
      aliveRef.current = false;
      clearTimeout(copiedTimerRef.current);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        // Chỉ đóng hộp thoại này, không đóng luôn thứ đang nằm phía sau
        event.stopImmediatePropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      // Giữ tiêu điểm trong hộp thoại
      const items = [...(dialogRef.current?.querySelectorAll("a[href], button:not([disabled]), input") || [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const outside = !dialogRef.current.contains(document.activeElement);
      if (outside || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  // Còn mở thì báo ngay trong hộp thoại, đã đóng thì báo bằng thông báo nổi
  const report = (tone, text) => {
    if (aliveRef.current) setStatus({ tone, text });
    else toast[tone](text);
  };

  const sendEmail = async (event) => {
    event.preventDefault();
    if (sending) return;
    const list = [...new Set(emails.split(/[,;]/).map((item) => item.trim().toLowerCase()).filter(Boolean))];
    if (!list.length) return report("error", "Hãy nhập ít nhất một email.");
    const invalid = list.filter((item) => !EMAIL_PATTERN.test(item));
    if (invalid.length) return report("error", `Email không hợp lệ: ${invalid.join(", ")}`);
    if (list.length > MAX_RECIPIENTS) {
      return report("error", `Mỗi lần chỉ gửi được tối đa ${MAX_RECIPIENTS} email.`);
    }

    setSending(true);
    setStatus(null);
    try {
      const { data } = await api.post(
        "/share/email",
        { type, id: resourceId, emails: list },
        { timeout: 60000 }
      );
      const sentText = `Đã gửi tới ${data.sent.join(", ")}.`;
      if (data.failed?.length) {
        // Giữ lại địa chỉ hỏng để bấm gửi lại
        if (aliveRef.current) setEmails(data.failed.join(", "));
        report("error", `${sentText} Không gửi được tới ${data.failed.join(", ")}.`);
      } else {
        if (aliveRef.current) setEmails("");
        report("success", sentText);
      }
    } catch (error) {
      let message = getApiErrorMessage(error);
      // 404 không kèm thông báo nghĩa là máy chủ còn chạy mã cũ
      if (error.response?.status === 404 && !error.response.data?.message) {
        message = "Máy chủ chưa có tính năng này. Hãy khởi động lại backend rồi thử lại.";
      } else if (error.code === "ECONNABORTED") {
        message = "Máy chủ phản hồi quá lâu, chưa rõ thư đã đi hay chưa.";
      }
      report("error", message);
    } finally {
      if (aliveRef.current) setSending(false);
    }
  };

  const copyLink = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      // Trình duyệt chặn Clipboard API (ví dụ mở bằng http qua địa chỉ IP): chép theo cách cũ
      linkRef.current?.select();
      ok = document.execCommand("copy");
    }
    if (!ok) {
      toast.error("Không thể sao chép liên kết. Hãy chép thủ công.");
      return;
    }
    clearTimeout(copiedTimerRef.current);
    setCopied(true);
    copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  const inputClass =
    "min-w-0 flex-1 border border-gg-accent/30 bg-gg-input px-3 py-2.5 text-sm text-gg-text outline-none placeholder:text-gg-muted focus:border-gg-accent";

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4 py-6">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-full w-full max-w-lg overflow-y-auto border border-gg-accent/40 bg-gg-panel p-5 text-left text-gg-text shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-xl font-bold tracking-wide uppercase">
              {heading}
            </h2>
            {title ? <p className="mt-0.5 truncate text-sm text-gg-muted">{title}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-gg-border text-gg-muted transition hover:border-gg-accent hover:text-gg-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {visibility === "private" ? (
          <p className="mt-3 flex items-start gap-2 border-l-2 border-amber-500 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              {noun.charAt(0).toUpperCase() + noun.slice(1)} đang ở chế độ <strong>Riêng tư</strong> nên người
              nhận chưa mở được. Tác giả cần chuyển sang Công khai hoặc “Bất kỳ ai có đường liên kết”.
            </span>
          </p>
        ) : null}

        {canEmail ? (
          <form onSubmit={sendEmail} noValidate className="mt-5">
            <div className="flex gap-2">
              <input
                ref={emailRef}
                type="text"
                inputMode="email"
                value={emails}
                onChange={(event) => {
                  setEmails(event.target.value);
                  setStatus(null);
                }}
                placeholder="Chia sẻ liên kết qua email..."
                aria-label="Email người nhận, cách nhau bởi dấu phẩy"
                aria-invalid={status?.tone === "error"}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={sending}
                className="gg-btn-primary shrink-0 px-3 py-2.5 text-sm whitespace-nowrap disabled:opacity-60 sm:px-4"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? "Đang gửi" : "Gửi email"}
              </button>
            </div>
            <p
              aria-live="polite"
              className={`mt-1.5 text-xs [overflow-wrap:anywhere] ${
                status?.tone === "error"
                  ? "text-rose-500"
                  : status?.tone === "success"
                    ? "text-emerald-600"
                    : "text-gg-muted"
              }`}
            >
              {status?.text || `Nhiều email cách nhau bằng dấu phẩy, tối đa ${MAX_RECIPIENTS}.`}
            </p>
          </form>
        ) : (
          <p className="mt-5 text-sm text-gg-muted">
            <Link to={`/login?next=${encodeURIComponent(sharePath)}`} className="font-bold text-gg-accent underline">
              Đăng nhập
            </Link>{" "}
            để gửi liên kết qua email.
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <input
            ref={linkRef}
            readOnly
            value={url}
            aria-label="Liên kết chia sẻ"
            onFocus={(event) => event.target.select()}
            onClick={(event) => event.target.select()}
            className={inputClass}
          />
          <button type="button" onClick={copyLink} className="gg-btn shrink-0 px-3 py-2.5 text-sm whitespace-nowrap sm:px-4">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            {copied ? "Đã chép!" : "Chép liên kết"}
          </button>
        </div>

        <div className="mt-4 space-y-2 border-t border-gg-accent/20 pt-4">
          <button
            type="button"
            onClick={() => openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`)}
            className="gg-btn w-full px-4 py-2.5 text-sm"
          >
            <FacebookIcon />
            Chia sẻ trên Facebook
          </button>
          <button
            type="button"
            onClick={() => {
              const text = title ? `${title} trên GGQuiz` : `Xem ${noun} này trên GGQuiz`;
              openPopup(
                `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`
              );
            }}
            className="gg-btn w-full px-4 py-2.5 text-sm"
          >
            <XBrandIcon />
            Chia sẻ trên X
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Hộp thoại chia sẻ dùng chung. `type`: "studyset" | "folder" | "exam".
 * Chỉ dựng khi mở nên mỗi lần mở đều bắt đầu từ trạng thái trống.
 */
function ShareModal({ open, ...props }) {
  return open ? <ShareDialog {...props} /> : null;
}

export default ShareModal;
