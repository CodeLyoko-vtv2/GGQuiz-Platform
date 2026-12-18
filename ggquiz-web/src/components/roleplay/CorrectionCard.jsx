import { BadgeCheck, Volume2 } from "lucide-react";
import { t } from "../../i18n";

/** Phân tích nằm ngay dưới câu người học: lời khen, hoặc chỗ cần sửa và câu chuẩn. */
function CorrectionCard({ analysis, technical, playing, onSpeak }) {
  if (analysis.verdict === "unclear") {
    return <p className="gg-rp-note text-gg-muted">{t("Siêu thú chưa nghe rõ câu này, hãy nói lại nhé.")}</p>;
  }
  if (analysis.verdict === "great") {
    return (
      <p className="gg-rp-praise">
        <BadgeCheck className="h-4 w-4 shrink-0" />
        {analysis.praise || (technical ? t("Chuẩn thuật ngữ chuyên ngành!") : t("Diễn đạt rất tự nhiên!"))}
      </p>
    );
  }
  return (
    <div className="gg-rp-fix">
      {analysis.issues.length ? (
        <ul className="space-y-1.5">
          {analysis.issues.map((issue, index) => (
            <li key={index} className="text-sm">
              {issue.original ? <s className="mr-1.5 text-gg-muted">{issue.original}</s> : null}
              {issue.fix ? <strong className="text-gg-text">{issue.fix}</strong> : null}
              {issue.explanation ? <span className="block text-xs text-gg-muted">{issue.explanation}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {analysis.suggestion ? (
        <div className="flex items-start gap-2 border-t border-gg-border pt-2">
          <button type="button" onClick={onSpeak} aria-pressed={playing} aria-label={t("Nghe câu chuẩn")} className="gg-tool p-1.5">
            <Volume2 className="h-4 w-4" />
          </button>
          <p className="min-w-0 text-sm">
            <span className="block text-xs font-bold text-gg-accent-2-text uppercase">{t("Câu chuẩn")}</span>
            <span className="font-semibold text-gg-text">{analysis.suggestion}</span>
            {analysis.suggestionMeaning ? (
              <span className="block text-xs text-gg-muted">{analysis.suggestionMeaning}</span>
            ) : null}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default CorrectionCard;
