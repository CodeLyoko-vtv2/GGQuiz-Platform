import { MessageSquareWarning } from "lucide-react";
import { formatDateTime } from "../../utils/dateFormat";
import { t } from "../../i18n";

/**
 * Đơn phúc khảo đang chờ của một thí sinh, trên phiếu chấm: lý do chung và từng câu kèm lý do,
 * bấm vào câu để mở câu đó và chấm lại.
 */
function AppealSummary({ requests, questions, currentId, onOpen }) {
  if (!requests.length) return null;
  const numberOf = (questionId) => questions.findIndex((item) => item.id === questionId) + 1;
  const whole = requests.filter((item) => !item.questionId);
  const items = requests
    .filter((item) => item.questionId && numberOf(item.questionId) > 0)
    .sort((a, b) => numberOf(a.questionId) - numberOf(b.questionId));
  const sentAt = requests.reduce(
    (first, row) => (!first || new Date(row.createdAt) < new Date(first) ? row.createdAt : first),
    null
  );

  return (
    <section aria-label={t("Đơn phúc khảo của thí sinh")} className="gg-tone gg-tone--warn px-4 py-3">
      <p className="gg-tone__label inline-flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
        <MessageSquareWarning className="h-4 w-4" />
        {t("Đơn phúc khảo của thí sinh · {count} câu · gửi lúc {time}", { count: items.length, time: formatDateTime(sentAt) })}
      </p>
      {whole.map((request) => (
        <p key={request.id} className="gg-tone__body mt-2 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
          <span className="font-bold">{t("Lý do chung:")}</span> {request.reason}
        </p>
      ))}
      {items.length ? (
        <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {items.map((request) => {
            const number = numberOf(request.questionId);
            const active = request.questionId === currentId;
            return (
              <li key={request.id}>
                <button
                  type="button"
                  onClick={() => onOpen(request.questionId)}
                  aria-current={active ? "true" : undefined}
                  className={`w-full border px-3 py-2 text-left text-sm transition ${
                    active ? "border-gg-accent bg-gg-panel" : "border-gg-border bg-gg-panel/60 hover:border-gg-accent"
                  }`}
                >
                  <span className="gg-tone__strong font-extrabold">{t("Câu {number}", { number })}</span>
                  <span className="gg-tone__body mt-0.5 line-clamp-2 block [overflow-wrap:anywhere]">{request.reason}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

export default AppealSummary;
