// "Đài Phong Ấn Thần Thú": năm mảnh xếp theo hình thần thú, mảnh mới mở bay từ bàn đấu vào ô.
import { pieceNames } from "./labels";
import { PIECES } from "../../../domain/magicDuel/config";
import { t } from "../../../i18n";

/** Vị trí của từng mảnh, theo đúng thứ tự mở. */
const SLOTS = ["head", "left", "body", "right", "legs"];

export default function SealAltar({ count }) {
  return (
    <aside className="gg-altar" aria-label={t("Đài Phong Ấn Thần Thú")}>
      <h3 className="gg-altar__title">{t("Đài Phong Ấn Thần Thú")}</h3>
      <p className="gg-altar__count">{t("{count} / {total} Mảnh", { count, total: PIECES })}</p>
      <ul className="gg-altar__beast">
        {pieceNames().map((name, index) => {
          const open = index < count;
          return (
            <li key={SLOTS[index]} className="gg-altar__slot" data-slot={SLOTS[index]} data-open={open}>
              {/* Đổi key khi mở khóa để mảnh ghép chạy hiệu ứng bay vào */}
              <span key={open ? "open" : "closed"} className="gg-altar__piece">
                <span className="gg-altar__name">{name}</span>
                <span className="sr-only">{open ? t("đã mở##seal") : t("chưa mở##seal")}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="gg-altar__note">{t("Thu thập đủ 5/5 mảnh để giải phóng Thần Thú & Toàn Thắng!")}</p>
    </aside>
  );
}
