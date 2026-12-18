import { useState } from "react";
import { t } from "../../i18n";

/** Ảnh của thẻ trong trò chơi. Link hỏng thì ẩn đi, trừ khi thẻ chỉ có ảnh (không còn gì để nhận ra). */
function CardImage({ card, className }) {
  const [failed, setFailed] = useState(false);
  if (!card.image) return null;
  if (failed) {
    return card.definition ? null : <span className="text-xs text-white/50">{t("(Ảnh không tải được)")}</span>;
  }
  return <img src={card.image} alt={t("Hình của thẻ")} className={className} onError={() => setFailed(true)} />;
}

export default CardImage;
