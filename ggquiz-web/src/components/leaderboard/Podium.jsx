// Bục vinh quang ba hạng đầu: sân khấu luôn tối, bục giật cấp 1 > 2 > 3 (styles/leaderboard.css)
import { Link } from "react-router-dom";
import { GiCrown } from "react-icons/gi";
import { PODIUM_SIZE, pedestalTier } from "../../domain/leaderboard";
import { rankById, rankMedal } from "../../domain/ranks";
import { displayNameOf, profilePath } from "../../domain/username";
import { intlLocale, t } from "../../i18n";
import AgentFigure from "../common/AgentFigure";
import AvatarMark from "../profile/AvatarMark";
import MedalEmblem from "./MedalEmblem";

const DUST = Array.from({ length: 26 }, (_, index) => ({
  "--x": `${(index * 37) % 100}%`,
  "--y": `${(index * 61) % 100}%`,
  "--delay": `${-((index * 0.9) % 7)}s`,
  "--speed": `${6 + ((index * 3) % 5)}s`,
  "--size": `${2 + (index % 3)}px`,
}));

function PodiumSpot({ player, place, found, metric }) {
  const rank = rankById(player.rankTier);
  const tier = pedestalTier(place);

  return (
    <li className="gg-podium__spot" data-place={place} data-tier={tier} data-found={found || undefined}>
      <Link to={profilePath(player)} className="gg-podium__link">
        <AgentFigure
          agentId={player.selectedAgent}
          tier={tier}
          pedestal={player.equippedCosmetics?.pedestal}
          className="gg-podium__figure"
          imageClassName="gg-podium__agent"
        >
          {place === 1 ? <GiCrown className="gg-podium__crown" aria-hidden="true" /> : null}
        </AgentFigure>
        <span className="gg-podium__base">
          <MedalEmblem place={place} className="gg-podium__medal" />
          <AvatarMark user={player} size="lg" />
          <span className="gg-podium__name">{displayNameOf(player)}</span>
          <span className="gg-podium__handle">@{player.username}</span>
          <span className="gg-podium__rank">
            <img src={rankMedal(rank.id)} alt="" />
            {t(rank.name)}
          </span>
          <span className="gg-podium__xp">
            {metric === "weeklyXp"
              ? t("+{xp} XP tuần này", { xp: Number(player.weeklyXp || 0).toLocaleString(intlLocale()) })
              : `${Number(player.xp || 0).toLocaleString(intlLocale())} XP`}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * `players`: ba người đầu theo thứ tự; `found`: { id, stamp } của người vừa được tìm;
 * `metric`: "xp" hoặc "weeklyXp" (bảng tuần).
 */
function Podium({ players, found, metric = "xp", ref }) {
  return (
    <div className="gg-arena" ref={ref}>
      {/* Nền sân khấu tách riêng để loang mờ sang phía danh sách, không có đường chia */}
      <span className="gg-arena__backdrop" aria-hidden="true">
        <span className="gg-arena__beams">
          <i />
          <i />
          <i />
        </span>
        <span className="gg-arena__dust">
          {DUST.map((style, index) => (
            <i key={index} style={style} />
          ))}
        </span>
      </span>
      {/* Đọc theo thứ tự 1, 2, 3; CSS đặt người đứng đầu vào giữa */}
      <ol className="gg-podium" aria-label={t("Ba người đứng đầu")}>
        {players.slice(0, PODIUM_SIZE).map((player, index) => {
          const hit = found?.id === player.id;
          return (
            // Tìm lại cùng một người thì dựng lại để hiệu ứng nảy chạy lần nữa
            <PodiumSpot
              key={hit ? `${player.id}-${found.stamp}` : player.id}
              player={player}
              place={index + 1}
              found={hit}
              metric={metric}
            />
          );
        })}
      </ol>
    </div>
  );
}

export default Podium;
