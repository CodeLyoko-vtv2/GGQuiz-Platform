import { useEffect, useState } from "react";
import { SCOPE_ALL, SCOPE_FOLLOWING, SCOPE_THIS } from "../../utils/plannerSeries";

const LABELS = {
  [SCOPE_THIS]: "Sự kiện này",
  [SCOPE_FOLLOWING]: "Sự kiện này và các sự kiện tiếp theo",
  [SCOPE_ALL]: "Tất cả sự kiện",
};

/** Hỏi phạm vi áp dụng khi sửa / xóa một buổi của sự kiện lặp lại. */
function RecurrenceScopeModal({ title, scopes, onCancel, onConfirm }) {
  const [scope, setScope] = useState(scopes[0]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center px-4">
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-slate-900/45"
        aria-label="Đóng"
        onClick={onCancel}
      />
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(scope);
        }}
        className="relative w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 text-gg-text shadow-[0_16px_40px_rgba(15,23,42,0.22)]"
      >
        <h2 className="text-lg font-extrabold text-gray-900">{title}</h2>

        <div className="mt-3 space-y-1">
          {scopes.map((value) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm font-medium hover:bg-gray-50 dark:hover:bg-white/10"
            >
              <input
                type="radio"
                name="planner-scope"
                value={value}
                checked={scope === value}
                onChange={() => setScope(value)}
                autoFocus={value === scopes[0]}
                className="h-4 w-4 shrink-0 accent-blue-600"
              />
              {LABELS[value]}
            </label>
          ))}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gg-muted hover:bg-gray-50 dark:hover:bg-white/10"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            OK
          </button>
        </div>
      </form>
    </div>
  );
}

export default RecurrenceScopeModal;
