import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useUserSettings } from "../../context/UserSettingsContext";
import { rankIndex } from "../../domain/ranks";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import RankUpModal from "./RankUpModal";
import Coin from "./Coin";

// Đang làm bài tính giờ thì để dành hộp chúc mừng, không chen ngang
const FOCUS_PATHS = /^\/(live|exams)\/[^/]+\/take/;

/** Nghe phần thưởng máy chủ trả về (api/client.js) và chúc mừng khi lên hạng. */
function RewardHost() {
  const { user, refreshUser } = useUserSettings();
  const { pathname } = useLocation();
  const [celebrating, setCelebrating] = useState(null);

  useEffect(() => {
    const onReward = (event) => {
      const { xp, coin } = event.detail;
      playFx("coin");
      toast(
        <span className="flex items-center gap-2 text-sm font-bold">
          <Coin className="h-5 w-5" />
          {t("+{xp} XP · +{coin} GGCoin", { xp, coin })}
        </span>,
        { duration: 3500 }
      );
      refreshUser();
    };
    window.addEventListener("ggquiz:reward", onReward);
    return () => window.removeEventListener("ggquiz:reward", onReward);
  }, [refreshUser]);

  const current = user?.rankTier;
  const seen = user?.seenRankTier;
  useEffect(() => {
    if (!current || !seen || FOCUS_PATHS.test(pathname)) return;
    if (rankIndex(current) > rankIndex(seen)) {
      setCelebrating((shown) => (shown?.to === current ? shown : { from: seen, to: current }));
    }
  }, [current, seen, pathname]);

  if (!celebrating) return null;
  return <RankUpModal from={celebrating.from} to={celebrating.to} onClose={() => setCelebrating(null)} />;
}

export default RewardHost;
