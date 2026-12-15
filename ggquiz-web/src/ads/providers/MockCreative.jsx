import { t } from "../../i18n";

/** Nội dung của một quảng cáo mô phỏng: giới thiệu chính các tính năng của GGQuiz. */
function MockCreative({ ad }) {
  return (
    <div className="gg-ad__creative" data-tone={ad.tone}>
      <span className="gg-ad__emblem" aria-hidden="true">
        {ad.emblem}
      </span>
      <div className="min-w-0">
        <p className="font-display text-lg leading-snug font-bold">{t(ad.title)}</p>
        <p className="mt-1 text-sm opacity-85">{t(ad.body)}</p>
      </div>
    </div>
  );
}

export default MockCreative;
