// Bảng thành tựu (/achievements của mình, /u/:username/achievements của người khác)
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { GiFlame, GiSandsOfTime } from "react-icons/gi";
import { getApiErrorMessage } from "../api/client";
import { getAchievements } from "../api/achievementApi";
import { useUserSettings } from "../context/UserSettingsContext";
import {
  BADGES,
  MILESTONE_GROUPS,
  achievementByKey,
  achievementDescription,
  achievementName,
  rarityName,
  RARITIES,
} from "../domain/achievements";
import { displayNameOf } from "../domain/username";
import { intlLocale, t } from "../i18n";
import AchievementBadge from "../components/achievements/AchievementBadge";
import StudyCalendar from "../components/achievements/StudyCalendar";
import BackButton from "../components/common/BackButton";
import HudDivider from "../components/common/HudDivider";
import ThematicLoader from "../components/common/ThematicLoader";

const unlockedOn = (value) =>
  new Date(value).toLocaleDateString(intlLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });

const rewardText = (row) => (row.xp || row.coin ? t("+{xp} XP · +{coin} GGCoin", { xp: row.xp, coin: row.coin }) : "");

/** Một ô huy hiệu: đã mở thì có màu, ngày mở và phần thưởng; chưa mở thì xám kèm thanh tiến độ. */
function AchievementTile({ item, row, value, unit }) {
  const rarity = rarityName(item);
  const current = Math.min(value || 0, item.goal);
  const amount = unit ? t(unit, { count: item.goal }) : item.goal;
  const hint = row
    ? `${achievementName(item)} (${rarity}) — ${achievementDescription(item)}`
    : t("Chưa mở khóa: {what}. Thưởng {xp} XP.", { what: achievementDescription(item), xp: RARITIES[item.rarity].xp });
  return (
    <li className="gg-achievement gg-card" data-rarity={item.rarity} data-locked={!row || undefined} title={hint}>
      <AchievementBadge item={item} locked={!row} size={68} />
      <p className="mt-2 text-sm leading-tight font-bold text-gg-text">{achievementName(item)}</p>
      <p className="gg-achievement__rarity">{rarity}</p>
      <p className="mt-1 text-xs leading-snug text-gg-muted">{achievementDescription(item)}</p>
      {row ? (
        <p className="mt-auto pt-2 text-[11px] font-semibold text-gg-muted">
          {t("Mở ngày {date}", { date: unlockedOn(row.unlockedAt) })}
          <br />
          <span className="text-gg-accent-text">{rewardText(row)}</span>
        </p>
      ) : (
        <div className="mt-auto w-full pt-2">
          <div
            className="gg-achievement__bar"
            role="progressbar"
            aria-label={achievementName(item)}
            aria-valuemin={0}
            aria-valuemax={item.goal}
            aria-valuenow={current}
          >
            <span style={{ width: `${(current / item.goal) * 100}%` }} />
          </div>
          <p className="mt-1 font-mono text-[11px] font-bold text-gg-muted">
            {current} / {amount}
          </p>
        </div>
      )}
    </li>
  );
}

function Latest({ row }) {
  const item = row && achievementByKey(row.key);
  return (
    <section className="gg-card gg-achievements__latest" aria-labelledby="latest-title">
      <h2 id="latest-title" className="gg-achievements__heading">{t("Mới mở khóa")}</h2>
      {item ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <span className="gg-achievements__glow" data-rarity={item.rarity}>
            <AchievementBadge item={item} size={128} />
          </span>
          <p className="mt-3 font-display text-xl font-bold text-gg-text uppercase">{achievementName(item)}</p>
          <p className="mt-1 text-sm text-gg-muted">{achievementDescription(item)}</p>
          <p className="mt-2 text-xs font-bold text-gg-muted">
            {rarityName(item)} · {unlockedOn(row.unlockedAt)}
          </p>
        </div>
      ) : (
        <p className="flex flex-1 items-center justify-center text-center text-sm text-gg-muted">
          {t("Chưa có thành tựu nào. Hãy học bộ thẻ đầu tiên để mở khóa.")}
        </p>
      )}
    </section>
  );
}

function Streak({ icon: Icon, value, label, best }) {
  return (
    <div className="gg-streak">
      <Icon className="gg-streak__icon" data-lit={value > 0 || undefined} />
      <p className="font-mono text-4xl leading-none font-bold text-gg-text">{value}</p>
      <p className="mt-1 text-sm font-bold text-gg-text">{label}</p>
      <p className="text-xs text-gg-muted">{t("Kỷ lục: {count}", { count: best })}</p>
    </div>
  );
}

function Achievements() {
  const { username: routeName } = useParams();
  const { user } = useUserSettings();
  const username = routeName || user?.username;
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(null);

  useEffect(() => {
    if (!username) return undefined;
    let cancelled = false;
    getAchievements(username)
      .then((data) => {
        if (cancelled) return;
        setLoaded(data);
        setFailed(null);
        if (data.reward) window.dispatchEvent(new CustomEvent("ggquiz:reward", { detail: data.reward }));
      })
      .catch((err) => !cancelled && setFailed({ username, message: getApiErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (!routeName && user?.username) return <Navigate to={`/u/${user.username}/achievements`} replace />;

  const data = loaded?.user.username === username?.toLowerCase() ? loaded : null;
  const error = failed?.username === username ? failed.message : "";

  if (!data) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-16 text-center">
        {error ? (
          <>
            <p className="text-sm text-gg-muted">{error}</p>
            <Link to="/" className="gg-btn mt-4 inline-flex px-4 py-2 text-sm">
              {t("Về trang chủ")}
            </Link>
          </>
        ) : (
          <ThematicLoader size="page" label={t("Đang tải thành tựu...")} />
        )}
      </div>
    );
  }

  const rows = new Map(data.unlocked.map((row) => [row.key, row]));
  const total = BADGES.length + MILESTONE_GROUPS.reduce((sum, group) => sum + group.items.length, 0);
  const latest = data.unlocked.find((row) => achievementByKey(row.key));
  const tile = (item, unit) => (
    <AchievementTile key={item.key} item={item} unit={unit} row={rows.get(item.key)} value={data.progress[item.key]} />
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-6 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <BackButton to={`/u/${data.user.username}`} className="mb-4" />
        <header className="mb-6">
          <h1 className="font-display text-3xl font-bold uppercase">{t("Bảng thành tựu")}</h1>
          <p className="mt-1 text-sm text-gg-muted">
            {displayNameOf(data.user)} · @{data.user.username} · {t("Đã mở {count} / {total}", { count: rows.size, total })}
          </p>
          <HudDivider />
        </header>

        <div className="gg-achievements__top">
          <Latest row={latest} />
          <section className="gg-card gg-achievements__calendar" aria-label={t("Lịch chuyên cần")}>
            <h2 className="gg-achievements__heading">{t("Lịch chuyên cần")}</h2>
            <StudyCalendar username={data.user.username} />
          </section>
          <section className="gg-card gg-achievements__streaks" aria-label={t("Chuỗi chuyên cần")}>
            <h2 className="gg-achievements__heading">{t("Chuỗi chuyên cần")}</h2>
            <Streak icon={GiFlame} value={data.streaks.day} best={data.best.day} label={t("ngày liên tiếp")} />
            <Streak icon={GiSandsOfTime} value={data.streaks.week} best={data.best.week} label={t("tuần liên tiếp")} />
            {data.isOwner ? (
              <Link to="/schedule" className="gg-btn mt-auto justify-center px-3 py-2 text-sm">
                {t("Điểm danh ở Đồng hồ thời không")}
              </Link>
            ) : null}
          </section>
        </div>

        <section className="mt-8" aria-labelledby="badges-title">
          <h2 id="badges-title" className="font-display text-2xl font-bold uppercase">{t("Huy hiệu hành vi")}</h2>
          <ul className="gg-achievements__grid">{BADGES.map((item) => tile(item))}</ul>
        </section>

        {MILESTONE_GROUPS.map((group) => (
          <section key={group.id} className="mt-8" aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="font-display text-2xl font-bold uppercase">{t(group.title)}</h2>
            <ul className="gg-achievements__grid">{group.items.map((item) => tile(item, group.unit))}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export default Achievements;
