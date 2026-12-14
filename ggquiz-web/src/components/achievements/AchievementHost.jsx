// Xét thành tựu sau mỗi thao tác ghi thành công (và khi vừa vào ứng dụng), rồi chúc mừng cái mới mở.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import api, { isTokenValid } from "../../api/client";
import { markAchievementsSeen, syncAchievements } from "../../api/achievementApi";
import { useUserSettings } from "../../context/UserSettingsContext";
import { achievementByKey, achievementDescription, achievementName, rarityName } from "../../domain/achievements";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import AchievementBadge from "./AchievementBadge";

// Đang làm bài thì để dành, không chen ngang
const FOCUS_PATHS = /^\/(live|exams)\/[^/]+\/take/;
const DELAY_MS = 1200;
const SHOW_MS = 8000;
// Những thao tác ghi không thể làm mở thành tựu nào
const IGNORED = /\/(achievements|ai|tts|heartbeat|violation|rank-seen|view)(\/|$|\?)/;

function AchievementHost() {
  const { user } = useUserSettings();
  const { pathname } = useLocation();
  const [queue, setQueue] = useState([]);
  const timer = useRef(0);
  const userId = user?.id;

  const run = useCallback(async () => {
    if (!isTokenValid()) return;
    try {
      const { unseen, reward } = await syncAchievements();
      // Thưởng đi cùng đường với mọi khoản khác: RewardHost báo XP và lên hạng
      if (reward) window.dispatchEvent(new CustomEvent("ggquiz:reward", { detail: reward }));
      const fresh = (unseen || []).filter((row) => achievementByKey(row.key));
      if (fresh.length) setQueue(fresh);
    } catch {
      // Máy chủ chưa sẵn sàng: lần thao tác sau xét lại
    }
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    const schedule = () => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(run, DELAY_MS);
    };
    const id = api.interceptors.response.use((response) => {
      const { method, url = "" } = response.config;
      if (method !== "get" && !IGNORED.test(url)) schedule();
      return response;
    });
    schedule();
    return () => {
      api.interceptors.response.eject(id);
      window.clearTimeout(timer.current);
    };
  }, [userId, run]);

  const current = userId ? queue[0] : null;
  const hidden = FOCUS_PATHS.test(pathname);
  const item = current && achievementByKey(current.key);
  const rest = queue.length - 1;

  const dismiss = useCallback(() => {
    setQueue((list) => {
      if (list[0]) markAchievementsSeen([list[0].key]).catch(() => {});
      return list.slice(1);
    });
  }, []);

  useEffect(() => {
    if (!current || hidden) return undefined;
    playFx("levelup");
    const id = window.setTimeout(dismiss, SHOW_MS);
    return () => window.clearTimeout(id);
  }, [current, hidden, dismiss]);

  if (!item || hidden) return null;
  return createPortal(
    <div className="gg-unlock" role="status" key={item.key}>
      <div className="gg-unlock__card gg-dialog" data-rarity={item.rarity}>
        <AchievementBadge item={item} size={76} className="gg-unlock__badge" />
        <div className="min-w-0 flex-1">
          <p className="gg-unlock__eyebrow">{t("Mở khóa thành tựu")} · {rarityName(item)}</p>
          <p className="font-display text-lg leading-tight font-bold text-gg-text uppercase">{achievementName(item)}</p>
          <p className="mt-0.5 text-xs text-gg-muted">{achievementDescription(item)}</p>
          <Link
            to={`/u/${user.username}/achievements`}
            onClick={dismiss}
            className="mt-1.5 inline-block text-xs font-bold text-gg-accent-text underline"
          >
            {rest > 0 ? t("Xem bảng thành tựu (còn {count} cái mới)", { count: rest }) : t("Xem bảng thành tựu")}
          </Link>
        </div>
        <button type="button" onClick={dismiss} aria-label={t("Đóng")} className="gg-unlock__close">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}

export default AchievementHost;
