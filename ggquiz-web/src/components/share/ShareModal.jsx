import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Check, Copy, Lock, X } from "lucide-react";
import toast from "react-hot-toast";
import EmailShareForm from "./EmailShareForm";
import SocialShareGrid from "./SocialShareGrid";
import { isTokenValid } from "../../api/client";
import { copyText } from "../../utils/clipboard";
import { trackShare } from "../../api/discoveryApi";
import { t } from "../../i18n";

/** `path(key)`: địa chỉ trên web của thứ được chia sẻ. Cùng các loại với services/shareResources ở máy chủ. */
const SHARE_TYPES = {
  studyset: {
    get heading() { return t("Chia sẻ bộ thẻ này"); },
    get noun() { return t("bộ thẻ"); },
    path: (id) => `/set/${id}`,
  },
  folder: {
    get heading() { return t("Chia sẻ hành trang này"); },
    get noun() { return t("hành trang"); },
    path: (id) => `/folder/${id}`,
  },
  exam: {
    get heading() { return t("Chia sẻ bí kíp này"); },
    get noun() { return t("bí kíp"); },
    path: (id) => `/exams/${id}`,
  },
  textbook: {
    get heading() { return t("Chia sẻ sách điện tử này"); },
    get noun() { return t("sách điện tử"); },
    path: (id) => `/curriculum/${id}`,
  },
  bookshelf: {
    get heading() { return t("Chia sẻ kệ sách này"); },
    get noun() { return t("kệ sách"); },
    path: (id) => `/curriculum/shelves/${id}`,
  },
  liveexam: {
    get heading() { return t("Chia sẻ phòng thi này"); },
    get noun() { return t("phòng thi"); },
    path: (code) => `/join/${code}`,
  },
  profile: {
    get heading() { return t("Chia sẻ hồ sơ này"); },
    get noun() { return t("hồ sơ"); },
    path: (username) => `/u/${username}`,
  },
};

const FOCUSABLE = "a[href], button:not([disabled]), input, textarea";

function ShareDialog({ type, resourceId, linkKey = resourceId, title, visibility, onClose }) {
  const { heading, noun, path } = SHARE_TYPES[type];
  const sharePath = path(linkKey);
  const url = `${window.location.origin}${sharePath}`;
  const message = title ? t("{title} trên GGQuiz", { title }) : t("Xem {noun} này trên GGQuiz", { noun });

  const [copied, setCopied] = useState(false);
  const titleId = useId();
  const dialogRef = useRef(null);
  const emailRef = useRef(null);
  const linkRef = useRef(null);
  const copiedTimerRef = useRef(null);

  // Chép liên kết, gửi thư hay mở mạng xã hội đều là một lượt chia sẻ (bảng xếp hạng)
  const shared = () => trackShare(type, resourceId);

  useEffect(() => {
    const previous = document.activeElement;
    (emailRef.current || linkRef.current)?.focus({ preventScroll: true });
    return () => {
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
      const items = [...(dialogRef.current?.querySelectorAll(FOCUSABLE) || [])];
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

  const copyLink = async () => {
    if (!(await copyText(url))) {
      toast.error(t("Không thể sao chép liên kết. Hãy chép thủ công."));
      return;
    }
    shared();
    clearTimeout(copiedTimerRef.current);
    setCopied(true);
    copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4 py-6">
      <div aria-hidden="true" className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="gg-dialog relative max-h-full w-full max-w-lg overflow-y-auto p-5 text-left shadow-2xl sm:p-6"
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
            aria-label={t("Đóng")}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-gg-border text-gg-muted transition hover:border-gg-accent hover:text-gg-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {visibility === "private" ? (
          <p className="mt-3 flex items-start gap-2 border-l-2 border-amber-500 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              {t("{noun} đang ở chế độ {mode} nên người nhận chưa mở được. Tác giả cần chuyển sang Công khai hoặc “Bất kỳ ai có đường liên kết”.", {
                noun: noun.charAt(0).toUpperCase() + noun.slice(1),
                mode: <strong>{t("Riêng tư")}</strong>,
              })}
            </span>
          </p>
        ) : null}

        {isTokenValid() ? (
          <EmailShareForm type={type} resourceId={resourceId} inputRef={emailRef} onShared={shared} />
        ) : (
          <p className="mt-5 text-sm text-gg-muted">
            <Link to={`/login?next=${encodeURIComponent(sharePath)}`} className="font-bold text-gg-accent underline">
              {t("Đăng nhập")}
            </Link>{" "}{t("để gửi liên kết qua email.")}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <input
            ref={linkRef}
            readOnly
            value={url}
            aria-label={t("Liên kết chia sẻ")}
            onFocus={(event) => event.target.select()}
            onClick={(event) => event.target.select()}
            className="min-w-0 flex-1 border border-gg-accent/30 bg-gg-input px-3 py-2.5 text-sm text-gg-text outline-none focus:border-gg-accent"
          />
          <button type="button" onClick={copyLink} className="gg-btn shrink-0 px-3 py-2.5 text-sm whitespace-nowrap sm:px-4">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            {copied ? t("Đã chép!") : t("Chép liên kết")}
          </button>
        </div>

        <div className="mt-4 border-t border-gg-accent/20 pt-4">
          <SocialShareGrid url={url} title={title || noun} message={message} onShared={shared} />
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Hộp thoại chia sẻ dùng chung. `type`: một khóa của SHARE_TYPES; `resourceId` gửi lên máy chủ,
 * `linkKey` là phần nằm trong địa chỉ khi khác id (mã phòng thi, username).
 * Chỉ dựng khi mở nên mỗi lần mở đều bắt đầu từ trạng thái trống.
 */
function ShareModal({ open, ...props }) {
  return open ? <ShareDialog {...props} /> : null;
}

export default ShareModal;
