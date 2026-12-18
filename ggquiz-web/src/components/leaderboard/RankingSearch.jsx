import { useId, useRef, useState } from "react";
import { CircleAlert, Search } from "lucide-react";
import { getApiErrorMessage } from "../../api/client";
import { normalizeUsername } from "../../domain/username";
import { t } from "../../i18n";

/**
 * Ô tra thứ hạng theo đúng @username. `onFind(username, isCurrent)` trả về false khi không có người đó;
 * `isCurrent()` cho biết người dùng chưa gõ gì khác trong lúc chờ.
 */
function RankingSearch({ onFind }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(0);
  const errorId = useId();

  const change = (event) => {
    requestRef.current += 1;
    setValue(event.target.value);
    setError("");
    setBusy(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    const username = normalizeUsername(value);
    if (!username || busy) return;
    requestRef.current += 1;
    const request = requestRef.current;
    const isCurrent = () => request === requestRef.current;
    setBusy(true);
    setError("");
    try {
      const found = await onFind(username, isCurrent);
      if (isCurrent() && !found) {
        setError(t("Không tìm thấy người dùng có username này. Vui lòng kiểm tra và thử lại."));
      }
    } catch (failure) {
      if (isCurrent()) setError(getApiErrorMessage(failure));
    } finally {
      if (isCurrent()) setBusy(false);
    }
  };

  return (
    <form role="search" onSubmit={submit} className="gg-ranksearch">
      <div className="gg-ranksearch__box" data-invalid={error ? true : undefined}>
        <input
          type="text"
          // Khung bao ngoài đã có viền khi focus / lỗi; bg-transparent tắt viền focus riêng của ô nhập
          className="bg-transparent"
          value={value}
          onChange={change}
          placeholder={t("Tìm chính xác @username trong bảng xếp hạng...")}
          aria-label={t("Tìm chính xác @username trong bảng xếp hạng...")}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
        />
        <button type="submit" disabled={busy} aria-label={t("Tìm trong bảng xếp hạng")} title={t("Tìm trong bảng xếp hạng")}>
          <Search className={`h-4 w-4 ${busy ? "animate-pulse" : ""}`} />
        </button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="gg-ranksearch__error">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </form>
  );
}

export default RankingSearch;
