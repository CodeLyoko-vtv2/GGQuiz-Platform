import { useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import toast from "react-hot-toast";
import ThematicLoader from "../common/ThematicLoader";
import api, { getApiErrorMessage } from "../../api/client";
import { inBatches } from "../../domain/batches";
import { parseRecipients } from "../../domain/shareRecipients";
import { t } from "../../i18n";

// Không giới hạn số người nhận: chia đợt để mỗi yêu cầu không quá lâu và thấy được tiến độ
const BATCH_SIZE = 25;

function errorMessage(error) {
  // 404 không kèm thông báo nghĩa là máy chủ còn chạy mã cũ
  if (error.response?.status === 404 && !error.response.data?.message) {
    return t("Máy chủ chưa có tính năng này. Hãy khởi động lại backend rồi thử lại.");
  }
  if (error.code === "ECONNABORTED") return t("Máy chủ phản hồi quá lâu, chưa rõ thư đã đi hay chưa.");
  return getApiErrorMessage(error);
}

/** Gửi lần lượt từng đợt. Dừng ở đợt lỗi đầu tiên; `unsent` gồm mọi địa chỉ chưa gửi được. */
async function sendInBatches(type, id, emails, onProgress) {
  const sent = [];
  const failed = [];
  let done = 0;
  for (const batch of inBatches(emails, BATCH_SIZE)) {
    onProgress(done);
    try {
      const { data } = await api.post("/share/email", { type, id, emails: batch }, { timeout: 120000 });
      sent.push(...data.sent);
      failed.push(...(data.failed || []));
    } catch (error) {
      return { sent, unsent: [...failed, ...emails.slice(done)], error: errorMessage(error) };
    }
    done += batch.length;
  }
  return { sent, unsent: failed, error: "" };
}

/** Ô dán danh sách email, bộ đếm và nút gửi của hộp Chia sẻ. */
function EmailShareForm({ type, resourceId, inputRef, onShared }) {
  const [text, setText] = useState("");
  const [progress, setProgress] = useState(null); // { done, total } khi đang gửi
  const [status, setStatus] = useState(null); // { tone: "error" | "success", text }
  const aliveRef = useRef(true);
  const { emails, invalid, duplicates } = useMemo(() => parseRecipients(text), [text]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Còn mở thì báo ngay trong hộp thoại, đã đóng thì báo bằng thông báo nổi
  const report = (tone, message) => {
    if (aliveRef.current) setStatus({ tone, text: message });
    else toast[tone](message);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (progress) return;
    if (!emails.length) {
      report("error", invalid.length ? t("Email không hợp lệ: {invalid}", { invalid: invalid.join(", ") }) : t("Hãy nhập ít nhất một email."));
      return;
    }

    setStatus(null);
    const total = emails.length;
    const skipped = invalid;
    const result = await sendInBatches(type, resourceId, emails, (done) => {
      if (aliveRef.current) setProgress({ done, total });
    });
    if (result.sent.length) onShared?.();
    if (aliveRef.current) {
      setProgress(null);
      // Giữ lại địa chỉ hỏng hoặc sai định dạng để sửa rồi gửi lại
      setText([...result.unsent, ...skipped].join("\n"));
    }

    const sentText = result.sent.length ? t("Đã gửi {count} email.", { count: result.sent.length }) : "";
    if (result.unsent.length) {
      const failedText = result.error || t("Không gửi được tới {failed}.", { failed: result.unsent.join(", ") });
      report("error", [sentText, failedText].filter(Boolean).join(" "));
    } else {
      report("success", sentText);
    }
  };

  const summary = [
    emails.length ? t("{count} email hợp lệ sẽ được gửi", { count: emails.length }) : "",
    invalid.length ? t("{count} mục không hợp lệ: {list}", { count: invalid.length, list: invalid.join(", ") }) : "",
    duplicates ? t("đã bỏ {count} email trùng", { count: duplicates }) : "",
  ].filter(Boolean);

  return (
    <form onSubmit={submit} noValidate className="mt-5">
      <textarea
        ref={inputRef}
        value={text}
        rows={3}
        onChange={(event) => {
          setText(event.target.value);
          setStatus(null);
        }}
        readOnly={Boolean(progress)}
        placeholder={t("Dán danh sách email, cách nhau bằng dấu phẩy, chấm phẩy, dấu cách hoặc xuống dòng...")}
        aria-label={t("Email người nhận")}
        aria-invalid={status?.tone === "error"}
        className="block w-full resize-y border border-gg-accent/30 bg-gg-input px-3 py-2.5 text-sm text-gg-text outline-none placeholder:text-gg-muted focus:border-gg-accent"
      />
      <div className="mt-2 flex items-start justify-between gap-3">
        <p aria-live="polite" data-share-summary className="min-w-0 flex-1 text-xs text-gg-muted [overflow-wrap:anywhere]">
          {summary.length ? summary.join(" · ") : t("Mỗi người nhận một thư riêng, không thấy địa chỉ của nhau.")}
        </p>
        <button
          type="submit"
          disabled={Boolean(progress) || !text.trim()}
          className="gg-btn-primary shrink-0 px-3 py-2.5 text-sm whitespace-nowrap disabled:opacity-60 sm:px-4"
        >
          {progress ? <ThematicLoader size="inline" /> : <Send className="h-4 w-4" />}
          {progress
            ? t("Đang gửi {done}/{total}", progress)
            : emails.length
              ? t("Gửi {count} email", { count: emails.length })
              : t("Gửi email")}
        </button>
      </div>
      {status ? (
        <p
          role="status"
          className={`mt-2 max-h-24 overflow-y-auto text-xs font-semibold [overflow-wrap:anywhere] ${
            status.tone === "error" ? "text-rose-500" : "text-emerald-600"
          }`}
        >
          {status.text}
        </p>
      ) : null}
    </form>
  );
}

export default EmailShareForm;
