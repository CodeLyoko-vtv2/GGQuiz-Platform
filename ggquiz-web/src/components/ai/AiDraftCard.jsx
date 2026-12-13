import { ExternalLink, Save } from "lucide-react";
import { CREATE_TOOLS } from "./aiCreateTools";
import {
  definitionName,
  definitionsOf,
  languageName,
  targetLanguagesOf,
} from "../../domain/cardLanguages";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";

function CardList({ cards, targets }) {
  return (
    <ol className="divide-y divide-gg-accent/15">
      {cards.map((card, index) => (
        <li key={index} className="grid grid-cols-2 gap-2 px-2.5 py-1.5">
          <span className="font-bold">{card.term}</span>
          <span className="space-y-0.5 text-gg-muted">
            {definitionsOf(card).map((definition, column) => (
              <span key={column} className="block">
                {targets.length > 1 ? (
                  <span className="font-semibold">
                    {definitionName(targets[column], column, targets.length)}:{" "}
                  </span>
                ) : null}
                {definition}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** "Tiếng Anh → Tiếng Việt, Tiếng Hàn"; rỗng với bản nháp cũ chưa có ngôn ngữ. */
function languagePair(draft) {
  const targets = targetLanguagesOf(draft).filter(Boolean);
  if (!targets.length) return "";
  const names = targets.map((code) => languageName(code)).join(", ");
  return `${languageName(draft.sourceLanguage, "?")} → ${names}`;
}

function QuestionList({ questions }) {
  return (
    <ol className="px-2.5 py-1">
      {questions.map((question, index) => {
        const previous = questions[index - 1];
        const newSection = question.meta?.sectionTitle !== previous?.meta?.sectionTitle;
        const newPassage = question.passage && question.passage !== previous?.passage;
        const isChoice = question.options.length > 0;
        return (
          <li key={index} className="py-1.5">
            {newSection ? (
              <p className="mb-1 font-bold text-gg-accent uppercase">{question.meta?.sectionTitle}</p>
            ) : null}
            {newPassage ? (
              <p className="mb-1.5 border-l-2 border-gg-accent/40 pl-2 whitespace-pre-line">{question.passage}</p>
            ) : null}
            {question.script && question.script !== previous?.script ? (
              <p className="mb-1.5 border-l-2 border-gg-accent/40 pl-2 whitespace-pre-line">
                <span className="font-bold">{t("Lời thoại (đọc thành âm thanh khi lưu):")}{" "}</span>
                {question.script}
              </p>
            ) : null}
            <p className="font-bold whitespace-pre-line">
              {t("Câu {number}", { number: index + 1 })}. {question.prompt}
            </p>
            {isChoice ? (
              <ul className="mt-1 space-y-0.5">
                {question.options.map((option) => {
                  const correct = option.key === question.correctKey;
                  return (
                    <li
                      key={option.key}
                      className={`border px-1.5 py-0.5 ${
                        correct ? "border-gg-accent bg-gg-accent/15 font-semibold" : "border-transparent"
                      }`}
                    >
                      {option.key}. {option.text}
                      {correct ? <span className="sr-only">{" "}{t("(đáp án đúng)")}</span> : null}
                    </li>
                  );
                })}
              </ul>
            ) : question.correctKey ? (
              <p className="mt-1">{t("Đáp án mẫu: {correctKey}", { correctKey: question.correctKey })}</p>
            ) : null}
            {question.explanation ? <p className="mt-0.5 text-gg-muted">{t("Lời giải: {explanation}", { explanation: question.explanation })}</p> : null}
          </li>
        );
      })}
    </ol>
  );
}

/** Thẻ xem trước học phần / đề thi Thần thú hộ mệnh vừa soạn. */
function AiDraftCard({ draft, busy, onSave }) {
  const tool = CREATE_TOOLS[draft.type];
  const isExam = draft.type === "exam";
  const Icon = tool.icon;
  const saved = Boolean(draft.savedId);
  return (
    <div className="mt-2 border border-gg-accent/40 bg-gg-accent/5">
      <div className="border-b border-gg-accent/25 p-2.5">
        <p className="inline-flex items-center gap-1 text-[11px] font-bold text-gg-accent">
          <Icon className="h-3.5 w-3.5" />
          {isExam
            ? t("Bí kíp · {length} câu · {durationMinutes} phút · {grade}", { length: draft.questions.length, durationMinutes: draft.durationMinutes, grade: gradeLabel(draft.grade) })
            : [t("Bộ thẻ · {length} thẻ", { length: draft.cards.length }), languagePair(draft)].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1 text-sm font-bold">{draft.title}</p>
        {draft.description ? <p className="text-xs text-gg-muted">{draft.description}</p> : null}
      </div>
      {/* tabIndex để cuộn được bằng bàn phím */}
      {/* relative: giữ chữ sr-only bên trong vùng cuộn, kẻo khung chat dài thêm một khoảng trống */}
      <div className="relative max-h-64 overflow-y-auto text-xs leading-relaxed" tabIndex={0} aria-label={t("Xem trước nội dung")}>
        {isExam ? (
          <QuestionList questions={draft.questions} />
        ) : (
          <CardList cards={draft.cards} targets={targetLanguagesOf(draft)} />
        )}
      </div>
      <div className="border-t border-gg-accent/25 p-2">
        <button type="button" disabled={busy} onClick={onSave} className="gg-btn-primary w-full px-3 py-2 text-xs disabled:opacity-60">
          {saved ? <ExternalLink className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
          {busy ? t("Đang lưu...") : saved ? t("Mở {noun}", { noun: tool.noun }) : t("Lưu & Mở {noun}", { noun: tool.noun })}
        </button>
        {!saved ? (
          <p className="mt-1 text-center text-[11px] text-gg-muted">{t("Lưu ở chế độ riêng tư, đổi được khi chỉnh sửa.")}</p>
        ) : null}
      </div>
    </div>
  );
}

export default AiDraftCard;
