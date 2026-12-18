// Vài huy hiệu nổi bật trên hồ sơ, kèm lối vào bảng thành tựu
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAchievements } from "../../api/achievementApi";
import { achievementByKey, achievementDescription, achievementName, RARITIES } from "../../domain/achievements";
import { t } from "../../i18n";
import AchievementBadge from "./AchievementBadge";

const SHOWN = 4;
const RANK = Object.keys(RARITIES);

/** Huy hiệu nổi bật nhất trước, còn lại là những cái mới mở gần đây. */
function pick(unlocked, featured) {
  const rows = unlocked.filter((row) => achievementByKey(row.key));
  const first = rows.find((row) => row.key === featured);
  const rest = rows.filter((row) => row !== first);
  return [first, ...rest]
    .filter(Boolean)
    .slice(0, SHOWN)
    .sort((a, b) => RANK.indexOf(achievementByKey(b.key).rarity) - RANK.indexOf(achievementByKey(a.key).rarity));
}

function BadgeShowcase({ username }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getAchievements(username)
      .then((result) => !cancelled && setData(result))
      // Không tải được thì hồ sơ vẫn hiện bình thường, chỉ thiếu khung huy hiệu
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (data?.user?.username !== username) return null;
  const shown = pick(data.unlocked, data.featured);

  return (
    <section className="gg-card mb-8 p-4" aria-labelledby="showcase-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="showcase-title" className="font-display text-xl font-bold text-gg-text uppercase">
          {t("Huy hiệu nổi bật")}
        </h2>
        <Link to={`/u/${username}/achievements`} className="gg-btn px-3 py-1.5 text-sm">
          {t("Xem tất cả thành tựu")}
        </Link>
      </div>
      {shown.length ? (
        <ul className="gg-showcase">
          {shown.map((row) => {
            const item = achievementByKey(row.key);
            return (
              <li key={row.key} title={achievementDescription(item)}>
                <AchievementBadge item={item} size={64} />
                <span className="text-xs leading-tight font-bold text-gg-text">{achievementName(item)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-gg-muted">{t("Chưa mở khóa thành tựu nào.")}</p>
      )}
    </section>
  );
}

export default BadgeShowcase;
