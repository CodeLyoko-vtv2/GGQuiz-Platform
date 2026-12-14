// Phần đầu Đại sảnh huyền thoại: tra thứ hạng, bục ba người đứng đầu và danh sách cuộn ảo
import { useEffect, useRef, useState } from "react";
import { searchPlayer } from "../../api/discoveryApi";
import { useUserSettings } from "../../context/UserSettingsContext";
import { FEATURES } from "../../domain/features";
import { PODIUM_SIZE } from "../../domain/leaderboard";
import useRanking from "../../hooks/useRanking";
import { t } from "../../i18n";
import { playFx } from "../../utils/fxSounds";
import HudDivider from "../common/HudDivider";
import ThematicLoader from "../common/ThematicLoader";
import PlayerRow from "./PlayerRow";
import Podium from "./Podium";
import RankingSearch from "./RankingSearch";
import VirtualRanking from "./VirtualRanking";

const HIGHLIGHT_MS = 2600;

const scrollBehavior = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

function RankingHall() {
  const { user } = useUserSettings();
  const { rows, total, me, error, add, ensure } = useRanking();
  // found: người đang được làm nổi; target: chỗ danh sách phải lướt tới
  const [found, setFound] = useState(null);
  const [target, setTarget] = useState(null);
  const podiumRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!found) return undefined;
    const timer = setTimeout(() => setFound(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [found]);

  const highlight = (hit) => {
    setFound(hit);
    playFx("found");
  };

  const find = async (username, isCurrent) => {
    setFound(null);
    const data = await searchPlayer(username);
    if (!data.found) return false;
    if (!isCurrent()) return true;
    add(data.players, data.total);
    const hit = { id: data.player.id, position: data.player.position };
    if (hit.position <= PODIUM_SIZE) {
      podiumRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
      highlight(hit);
    } else {
      listRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
      setTarget(hit);
    }
    return true;
  };

  const podium = rows
    ? Array.from({ length: PODIUM_SIZE }, (_, index) => rows.get(index + 1)).filter(Boolean)
    : [];

  return (
    <section className="gg-hall" aria-labelledby="hall-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="hall-title" className="font-display text-3xl font-bold tracking-wide text-gg-text uppercase">
            {FEATURES.home.label}
          </h1>
          <p className="text-sm text-gg-muted">{t("Bảng xếp hạng người học theo hạng và XP")}</p>
        </div>
        <RankingSearch onFind={find} />
      </header>
      <HudDivider />
      {!rows ? (
        error ? (
          <p className="text-sm text-gg-danger-text">{error}</p>
        ) : (
          <ThematicLoader size="section" label={t("Đang tải bảng xếp hạng...")} />
        )
      ) : (
        <>
          <Podium players={podium} found={found} ref={podiumRef} />
          {total > PODIUM_SIZE ? (
            <VirtualRanking
              ref={listRef}
              rows={rows}
              total={total}
              myId={user?.id}
              found={found}
              target={target}
              onArrive={highlight}
              onNeed={ensure}
            />
          ) : null}
          {me && me.position > PODIUM_SIZE ? (
            <div aria-label={t("Vị trí của bạn")} className="gg-hall__me">
              <PlayerRow player={me} mine />
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

export default RankingHall;
