import { useEffect, useState } from "react";
import { supportErrorMessage, suggestUsers } from "../../api/supportApi";
import { INPUT } from "./fields";
import { t } from "../../i18n";

export const cleanUsername = (value) => value.trim().replace(/^@+/, "").toLowerCase();

/** Ô "@username người bị báo cáo": gợi ý khi gõ và cho biết tên đó có thật không (`onFound`). */
function UsernameSearch({ value, onChange, onFound, myUsername, error }) {
  const [result, setResult] = useState({ query: "", users: [], error: "" });
  const [focused, setFocused] = useState(false);
  const query = cleanUsername(value);
  const isMe = Boolean(myUsername) && query === myUsername;

  useEffect(() => {
    onFound(null);
    if (query.length < 2 || isMe) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      suggestUsers(query)
        .then((users) => {
          if (cancelled) return;
          setResult({ query, users, error: "" });
          onFound(users.find((user) => user.username === query) || null);
        })
        .catch((err) => {
          if (!cancelled) setResult({ query, users: [], error: supportErrorMessage(err) });
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isMe]);

  const ready = result.query === query && query.length >= 2;
  const match = ready ? result.users.find((user) => user.username === query) : null;
  const others = ready && focused && !match ? result.users : [];

  let status = null;
  if (error) status = <span className="text-(color:--gg-danger-text)">{error}</span>;
  else if (isMe) status = <span className="text-(color:--gg-danger-text)">{t("Bạn không thể tự báo cáo chính mình.")}</span>;
  else if (ready && result.error) status = <span className="text-(color:--gg-danger-text)">{result.error}</span>;
  else if (match) status = <span className="text-(color:--gg-ok-text)">{t("Đã tìm thấy: {name}", { name: match.displayName })}</span>;
  else if (ready && !others.length) status = <span className="text-(color:--gg-danger-text)">{t("Không tìm thấy người dùng có @username này.")}</span>;

  return (
    <div>
      <label htmlFor="report-username" className="text-sm font-bold text-gg-text">
        {t("@username người bị báo cáo")}
      </label>
      <input
        id="report-username"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoComplete="off"
        spellCheck={false}
        maxLength={31}
        placeholder="@username"
        className={`${INPUT} mt-1.5`}
      />
      {others.length ? (
        <ul className="gg-menu mt-1 max-h-44 overflow-y-auto p-1">
          {others.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                // Giữ con trỏ trong ô để danh sách không biến mất trước khi bấm trúng
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onChange(user.username)}
                className="flex w-full items-baseline gap-2 px-2 py-1.5 text-left text-sm hover:bg-gg-accent/15"
              >
                <span className="truncate font-semibold text-gg-text">{user.displayName}</span>
                <span className="truncate text-xs text-gg-muted">@{user.username}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p aria-live="polite" className="mt-1 text-xs font-medium">{status}</p>
    </div>
  );
}

export default UsernameSearch;
