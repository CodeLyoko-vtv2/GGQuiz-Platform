import { Star } from "lucide-react";
import { MAX_STARS } from "../../domain/companions";
import { t } from "../../i18n";

function Stars({ count, className = "" }) {
  return (
    <span
      role="img"
      aria-label={t("{count}/{max} sao", { count, max: MAX_STARS })}
      className={`inline-flex gap-0.5 ${className}`}
    >
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <Star key={index} data-on={index < count || undefined} className="gg-star h-3.5 w-3.5" />
      ))}
    </span>
  );
}

export default Stars;
