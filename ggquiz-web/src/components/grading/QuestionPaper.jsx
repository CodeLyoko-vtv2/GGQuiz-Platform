import { essayToPlainText, getFormat, isOpenFormat, sanitizeHtml } from "../../utils/examFormats";
import AnswerOptions from "../exams/AnswerOptions";
import AnswerReference from "../exams/AnswerReference";
import EssayAnnotator from "../exams/EssayAnnotator";
import { t } from "../../i18n";

function StudentWork({ question, isManual, comments, readOnly, onComments }) {
  const answer = question.studentAnswer;
  if (question.options?.length) {
    return (
      <>
        <AnswerOptions question={question} given={answer} chosenLabel={t("Thí sinh chọn")} />
        {String(answer || "").trim() ? null : (
          <p className="mt-2 text-sm text-gg-muted">{t("Thí sinh không chọn đáp án.")}</p>
        )}
      </>
    );
  }
  if (question.type === "speaking") {
    return String(answer || "").startsWith("data:audio") ? (
      <audio controls src={answer} className="mt-2 w-full">
        {t("Trình duyệt không hỗ trợ audio.")}
      </audio>
    ) : (
      <p className="mt-2 text-sm text-gg-muted">{t("Thí sinh chưa nộp file ghi âm.")}</p>
    );
  }
  // Hiện chữ thuần để không chạy mã do thí sinh gửi lên
  const text = essayToPlainText(answer);
  if (!isManual) {
    return (
      <p className="mt-2 border border-gg-border px-4 py-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
        {text.trim() ? text : t("Thí sinh chưa trả lời.")}
      </p>
    );
  }
  return (
    <div className="mt-2">
      <EssayAnnotator
        text={text}
        comments={comments}
        readOnly={readOnly}
        onAdd={(comment) => onComments([...comments, comment])}
        onRemove={(commentId) => onComments(comments.filter((item) => item.id !== commentId))}
      />
      {readOnly || !text.trim() ? null : (
        <p className="mt-1.5 text-xs text-gg-muted">{t("Bôi đen một đoạn trong bài viết để nhận xét riêng đoạn đó.")}</p>
      )}
    </div>
  );
}

/** Đề bài và bài làm của thí sinh cho một câu trên phiếu chấm. */
function QuestionPaper({ question, number, weight, isManual, comments, readOnly, onComments }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-bold tracking-wide text-indigo-600 uppercase">
        {t("Câu {number} · {shortLabel} · {partTitle} · Đề bài {groupNumber}", { number, shortLabel: getFormat(question.type).shortLabel, partTitle: weight.partTitle, groupNumber: weight.groupNumber })}
      </p>
      {weight.groupTitle && weight.groupTitle !== question.passage ? (
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-gg-muted">{weight.groupTitle}</p>
      ) : null}
      {question.audioUrl ? (
        <audio controls src={question.audioUrl} className="w-full">
          {t("Trình duyệt không hỗ trợ audio.")}
        </audio>
      ) : null}
      {question.passage ? (
        <div className="max-h-60 overflow-y-auto border border-gg-border bg-gg-bg p-4 text-sm leading-relaxed whitespace-pre-wrap">
          {question.passage}
        </div>
      ) : null}
      {isOpenFormat(question.type) ? (
        <div
          className="exam-rich-text text-base font-semibold"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(question.prompt) }}
        />
      ) : (
        <p className="text-base font-semibold whitespace-pre-wrap">{question.prompt}</p>
      )}
      {question.meta?.starter ? (
        <p className="text-sm text-gg-muted">
          {t("Gợi ý:")}{" "}<span className="font-semibold">{question.meta.starter}</span>
        </p>
      ) : null}

      <div className="border-t border-gg-border pt-3">
        <p className="text-xs font-bold tracking-wide text-gg-muted uppercase">{t("Bài làm của thí sinh")}</p>
        <StudentWork
          key={question.id}
          question={question}
          isManual={isManual}
          comments={comments}
          readOnly={readOnly}
          onComments={onComments}
        />
      </div>
      <AnswerReference question={question} isManual={isManual} />
    </div>
  );
}

export default QuestionPaper;
