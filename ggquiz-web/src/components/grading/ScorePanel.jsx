import { Sparkles, Trash2 } from "lucide-react";
import { formatPoints, formatTen } from "../../utils/scoreFormat";
import { formatDateTime } from "../../utils/dateFormat";
import SpeakingRecorder from "../exams/SpeakingRecorder";
import ScoreInput from "./ScoreInput";
import { t } from "../../i18n";

/** Khung nhắc yêu cầu phúc khảo đang chờ xử lý. */
export function ReviewRequestNote({ request, target }) {
  return (
    <div className="border border-rose-300 bg-rose-50 px-4 py-3 dark:border-rose-500/40 dark:bg-rose-500/10">
      <p className="text-xs font-bold tracking-wide text-rose-700 uppercase dark:text-rose-300">
        {t("Cần phúc khảo {target} · {formatDateTime}", { target, formatDateTime: formatDateTime(request.createdAt) })}
      </p>
      <p className="mt-1 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{request.reason}</p>
    </div>
  );
}

/** Trọng số, ô điểm thang 10, nhận xét và ghi âm nhận xét cho một câu. */
function ScorePanel({
  question,
  number,
  weight,
  info,
  item,
  requests,
  suggestion,
  readOnly,
  quit,
  appeal,
  onChange,
  onApplySuggestion,
}) {
  const scoreInput = (
    <ScoreInput
      key={question.id}
      value={item.score}
      maxPoints={weight.questionMax}
      disabled={readOnly}
      onChange={(score) => onChange({ score })}
    />
  );

  return (
    <div className="space-y-4">
      {requests.map((request) => (
        <ReviewRequestNote key={request.id} request={request} target={t("câu {number}", { number })} />
      ))}

      <div className="border border-gg-border bg-gg-bg px-4 py-3">
        <p className="text-sm font-extrabold">{t("Trọng số tối đa: {formatPoints} điểm", { formatPoints: formatPoints(weight.questionMax) })}</p>
        <p className="mt-1 text-xs text-gg-muted">
          {t("Đề bài {groupNumber} ({groupSize} câu): {formatPoints} điểm · {partTitle}: {formatPoints2} điểm", { groupNumber: weight.groupNumber, groupSize: weight.groupSize, formatPoints: formatPoints(weight.groupMax), partTitle: weight.partTitle, formatPoints2: formatPoints(weight.partMax) })}
        </p>
      </div>

      {quit ? (
        <p className="text-sm text-gg-muted">{t("Thí sinh bỏ cuộc nên câu này nhận 0 điểm.")}</p>
      ) : info.isManual ? (
        scoreInput
      ) : (
        <div className="space-y-3">
          <p className="text-sm">
            {info.overridden ? (
              <>{t("Chấm lại {formatTen}/10", { formatTen: formatTen(info.score10) })}</>
            ) : (
              <>
                {t("Chấm tự động:")}{" "}<span className="font-bold">{info.isCorrect ? t("Đúng") : info.answered ? "Sai" : t("Bỏ trống")}</span>
              </>
            )}{" "}{t("· {formatPoints} / {formatPoints2} điểm", { formatPoints: formatPoints(info.earned), formatPoints2: formatPoints(info.maxScore) })}
          </p>
          {appeal ? (
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={Boolean(item.override)}
                onChange={(event) =>
                  onChange(
                    event.target.checked ? { override: true } : { override: false, score: null }
                  )
                }
              />
              {t("Chấm lại câu này theo phúc khảo")}
            </label>
          ) : null}
          {item.override ? scoreInput : null}
        </div>
      )}

      {suggestion ? (
        <div className="border border-indigo-200 bg-indigo-50 px-4 py-3 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            {t("Trợ thủ linh thú gợi ý: {formatTen}/10", { formatTen: formatTen(suggestion.score) })}
          </p>
          {suggestion.comment ? (
            <p className="mt-1 text-sm whitespace-pre-wrap">{suggestion.comment}</p>
          ) : null}
          {readOnly ? null : (
            <button type="button" onClick={onApplySuggestion} className="gg-btn mt-2 px-3 py-1.5 text-xs">
              {t("Dùng điểm gợi ý")}
            </button>
          )}
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">{t("Nhận xét câu {number}", { number })}</span>
        <textarea
          value={item.comment}
          onChange={(event) => onChange({ comment: event.target.value })}
          disabled={readOnly}
          maxLength={4000}
          rows={4}
          placeholder={t("Nhận xét về ý tưởng, ngữ pháp, phát âm...")}
          className="w-full resize-y border border-gg-border px-3 py-2 text-sm outline-none focus:border-indigo-500 disabled:opacity-60"
        />
      </label>

      {readOnly ? (
        item.voiceComment?.dataUrl ? (
          <audio controls src={item.voiceComment.dataUrl} className="w-full">
            {t("Trình duyệt không hỗ trợ audio.")}
          </audio>
        ) : null
      ) : (
        <div>
          <p className="mb-1.5 text-sm font-bold">{t("Thu âm nhận xét")}</p>
          <SpeakingRecorder
            key={question.id}
            value={item.voiceComment}
            onChange={(voiceComment) => onChange({ voiceComment })}
          />
          {item.voiceComment?.dataUrl ? (
            <button
              type="button"
              onClick={() => onChange({ voiceComment: null })}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("Xóa ghi âm nhận xét")}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default ScorePanel;
