import { useState } from "react";
import toast from "react-hot-toast";
import EvidencePicker from "./EvidencePicker";
import { INPUT, choiceClass } from "./fields";
import { sendFeedback, supportErrorMessage } from "../../api/supportApi";
import { FEEDBACK_CATEGORIES, MAX_TEXT, MIN_TEXT } from "../../domain/support";
import { t } from "../../i18n";

function FeedbackForm({ onBusyChange, onDone }) {
  const [category, setCategory] = useState("bug");
  const [message, setMessage] = useState("");
  const [evidence, setEvidence] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const setSending = (value) => {
    setBusy(value);
    onBusyChange?.(value);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (message.trim().length < MIN_TEXT) {
      setError(t("Hãy mô tả ít nhất {min} ký tự.", { min: MIN_TEXT }));
      return;
    }
    setError("");
    setSending(true);
    try {
      await sendFeedback({ category, message }, evidence.map((item) => item.file));
      toast.success(t("Đã gửi phản hồi"));
      setSending(false);
      onDone();
    } catch (err) {
      toast.error(supportErrorMessage(err));
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <fieldset>
        <legend className="text-sm font-bold text-gg-text">{t("Danh mục")}</legend>
        <div className="mt-1.5 grid gap-2">
          {FEEDBACK_CATEGORIES.map((item) => (
            <label key={item.value} className={choiceClass(category === item.value)}>
              <input
                type="radio"
                name="category"
                value={item.value}
                checked={category === item.value}
                onChange={() => setCategory(item.value)}
                className="accent-(--gg-accent)"
              />
              {t(item.label)}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="feedback-message" className="text-sm font-bold text-gg-text">
          {t("Nội dung chi tiết")}
        </label>
        <textarea
          id="feedback-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          maxLength={MAX_TEXT}
          placeholder={t("Góp ý tính năng, báo lỗi, hoặc ý tưởng mới...")}
          className={`${INPUT} mt-1.5`}
        />
        {error ? <p className="mt-1 text-xs font-medium text-(color:--gg-danger-text)">{error}</p> : null}
      </div>

      <EvidencePicker value={evidence} onChange={setEvidence} />

      <button type="submit" disabled={busy} className="gg-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
        {busy ? t("Đang gửi...") : t("Gửi phản hồi")}
      </button>
    </form>
  );
}

export default FeedbackForm;
