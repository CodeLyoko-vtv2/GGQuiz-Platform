import { Check, X } from "lucide-react";
import { USERNAME_MAX, normalizeUsername } from "../../domain/username";
import { t } from "../../i18n";

const TONES = {
  available: "text-emerald-600 dark:text-emerald-400",
  taken: "text-red-600 dark:text-red-400",
  invalid: "text-red-600 dark:text-red-400",
};

/** Ô nhập @username kèm trạng thái kiểm tra trực tiếp (từ useUsernameAvailability). */
function UsernameField({ id, value, onChange, availability, labelClassName = "", lockedNote = "" }) {
  const { status, message, suggestion } = availability;
  const failed = status === "taken" || status === "invalid";
  const Icon = status === "available" ? Check : failed ? X : null;

  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {t("Tên người dùng (@username)")}
      </label>
      <div
        className={`mt-1 flex border bg-gg-input transition focus-within:border-gg-accent ${
          failed ? "border-red-500/60" : "border-gg-accent/25"
        }`}
      >
        <span
          aria-hidden="true"
          className="flex items-center border-r border-gg-border bg-gg-accent/10 px-3 font-bold text-gg-muted"
        >
          @
        </span>
        <input
          id={id}
          name="username"
          type="text"
          value={value}
          onChange={(event) => onChange(normalizeUsername(event.target.value))}
          maxLength={USERNAME_MAX}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={Boolean(lockedNote)}
          aria-invalid={failed}
          aria-describedby={`${id}-status`}
          placeholder="ten_cua_ban"
          className="w-full min-w-0 border-0! px-3 py-2.5 font-medium text-gg-text outline-none placeholder:text-gg-muted disabled:text-gg-muted"
        />
      </div>
      <p
        id={`${id}-status`}
        aria-live="polite"
        className={`mt-1 flex min-h-4 items-start gap-1 text-xs font-medium ${TONES[status] || "text-gg-muted"}`}
      >
        {Icon ? <Icon className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
        <span>{lockedNote || message || t("3–30 ký tự: chữ không dấu, số, dấu _ và dấu chấm.")}</span>
      </p>
      {status === "taken" && suggestion ? (
        <button
          type="button"
          onClick={() => onChange(suggestion)}
          className="mt-1 text-xs font-semibold text-gg-accent hover:underline"
        >
          {t("Dùng @{suggestion}", { suggestion })}
        </button>
      ) : null}
    </div>
  );
}

export default UsernameField;
