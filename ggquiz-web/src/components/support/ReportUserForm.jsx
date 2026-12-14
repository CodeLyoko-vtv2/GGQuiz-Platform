import { useState } from "react";
import toast from "react-hot-toast";
import EvidencePicker from "./EvidencePicker";
import UsernameSearch, { cleanUsername } from "./UsernameSearch";
import { INPUT, choiceClass } from "./fields";
import { sendReport, supportErrorMessage } from "../../api/supportApi";
import { useUserSettings } from "../../context/UserSettingsContext";
import { MAX_TEXT, MIN_TEXT, REPORT_REASONS } from "../../domain/support";
import { t } from "../../i18n";

/** Biểu mẫu báo cáo vi phạm. `lockedUsername`: mở từ hồ sơ thì điền sẵn và khóa cố định @username. */
function ReportUserForm({ lockedUsername, onBusyChange, onDone }) {
  const { user } = useUserSettings();
  const [username, setUsername] = useState("");
  const [found, setFound] = useState(null);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const [evidence, setEvidence] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const setSending = (value) => {
    setBusy(value);
    onBusyChange?.(value);
  };

  const submit = async (event) => {
    event.preventDefault();
    const target = lockedUsername || cleanUsername(username);
    const next = {};
    if (!target || (!lockedUsername && found?.username !== target)) next.username = t("Hãy nhập đúng @username của một người dùng.");
    if (!reason) next.reason = t("Hãy chọn lý do vi phạm.");
    if (detail.trim().length < MIN_TEXT) next.detail = t("Hãy mô tả ít nhất {min} ký tự.", { min: MIN_TEXT });
    setErrors(next);
    if (Object.keys(next).length) return;

    setSending(true);
    try {
      await sendReport({ username: target, reason, detail }, evidence.map((item) => item.file));
      toast.success(t("Đã gửi báo cáo. Quản trị viên sẽ xem xét."));
      setSending(false);
      onDone();
    } catch (error) {
      toast.error(supportErrorMessage(error));
      setSending(false);
    }
  };

  const problem = (text) => (text ? <p className="mt-1 text-xs font-medium text-(color:--gg-danger-text)">{text}</p> : null);

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {lockedUsername ? (
        <div>
          <label htmlFor="report-locked" className="text-sm font-bold text-gg-text">
            {t("@username người bị báo cáo")}
          </label>
          <input id="report-locked" value={`@${lockedUsername}`} readOnly className={`${INPUT} mt-1.5 cursor-not-allowed font-semibold opacity-80`} />
        </div>
      ) : (
        <UsernameSearch value={username} onChange={setUsername} onFound={setFound} myUsername={user?.username} error={errors.username} />
      )}

      <fieldset>
        <legend className="text-sm font-bold text-gg-text">{t("Lý do vi phạm")}</legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {REPORT_REASONS.map((item) => (
            <label key={item.value} className={choiceClass(reason === item.value)}>
              <input
                type="radio"
                name="reason"
                value={item.value}
                checked={reason === item.value}
                onChange={() => setReason(item.value)}
                className="accent-(--gg-accent)"
              />
              {t(item.label)}
            </label>
          ))}
        </div>
        {problem(errors.reason)}
      </fieldset>

      <div>
        <label htmlFor="report-detail" className="text-sm font-bold text-gg-text">
          {t("Mô tả chi tiết")}
        </label>
        <textarea
          id="report-detail"
          value={detail}
          onChange={(event) => setDetail(event.target.value)}
          rows={4}
          maxLength={MAX_TEXT}
          placeholder={t("Chuyện gì đã xảy ra, ở đâu, khi nào?")}
          className={`${INPUT} mt-1.5`}
        />
        {problem(errors.detail)}
      </div>

      <EvidencePicker value={evidence} onChange={setEvidence} />

      <button type="submit" disabled={busy} className="gg-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
        {busy ? t("Đang gửi...") : t("Gửi báo cáo")}
      </button>
    </form>
  );
}

export default ReportUserForm;
