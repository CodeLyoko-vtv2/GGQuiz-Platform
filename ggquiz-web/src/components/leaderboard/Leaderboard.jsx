// Bảng người học: bục vinh danh ba người đứng đầu và danh sách từ hạng 4 (styles/leaderboard.css)
import { Link } from "react-router-dom";
import { GiCrown } from "react-icons/gi";
import { agentImage } from "../../domain/agents";
import { achievementByKey, achievementName } from "../../domain/achievements";
import { rankById, rankMedal } from "../../domain/ranks";
import { displayNameOf, profilePath } from "../../domain/username";
import { intlLocale, t } from "../../i18n";
import AvatarMark from "../profile/AvatarMark";

const xpText = (xp) => `${Number(xp || 0).toLocaleString(intlLocale())} XP`;

function RankLine({ player, className = "" }) {
  const rank = rankById(player.rankTier);
  return (
    <span className={`flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs font-bold text-gg-muted ${className}`}>
      <img src={rankMedal(rank.id)} alt="" className="h-5 w-5 object-contain" />
      <span>{t(rank.name)}</span>
      <span aria-hidden="true">·</span>
      <span className="font-mono">{xpText(player.xp)}</span>
    </span>
  );
}

function PodiumSpot({ player }) {
  const place = player.position;
  return (
    <li className="gg-podium__spot" data-place={place}>
      <Link to={profilePath(player)} className="gg-podium__link">
        <span className="gg-podium__figure">
          {place === 1 ? (
            <>
              <GiCrown className="gg-podium__crown" aria-hidden="true" />
              <img className="gg-podium__agent" src={agentImage(player.selectedAgent)} alt="" draggable={false} />
            </>
          ) : (
            // Người đứng đầu đã có hình toàn thân; khung hạng chỉ dành cho hai người còn lại
            <AvatarMark user={player} size="lg" />
          )}
        </span>
        <span className="gg-podium__base">
          <span className="gg-podium__place">{place}</span>
          <span className="gg-podium__name">{displayNameOf(player)}</span>
          <span className="block w-full truncate text-xs text-gg-muted">@{player.username}</span>
          <RankLine player={player} className="mt-1 justify-center" />
        </span>
      </Link>
    </li>
  );
}

export function Podium({ players }) {
  // Đọc theo thứ tự 1, 2, 3; CSS đặt người đứng đầu vào giữa
  return (
    <ol className="gg-podium" aria-label={t("Ba người đứng đầu")}>
      {players.slice(0, 3).map((player) => (
        <PodiumSpot key={player.id} player={player} />
      ))}
    </ol>
  );
}

export function PlayerRow({ player, mine = false }) {
  const rank = rankById(player.rankTier);
  const badge = player.achievement && achievementByKey(player.achievement);
  const path = profilePath(player);
  return (
    <div className="gg-banner" data-mine={mine || undefined}>
      <span className="gg-banner__place">{player.position}</span>
      <span className="gg-banner__avatar">
        <AvatarMark user={player} size="lg" />
        <img src={rankMedal(rank.id)} alt="" className="gg-banner__medal" />
      </span>
      <span className="gg-banner__info">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="truncate font-bold text-gg-text">{displayNameOf(player)}</span>
          <span className="truncate text-xs text-gg-muted">@{player.username}</span>
          {mine ? <span className="gg-banner__you">{t("Bạn")}</span> : null}
          {badge ? <span className="gg-banner__title" data-rarity={badge.rarity}>{achievementName(badge)}</span> : null}
        </span>
        <RankLine player={player} className="mt-0.5" />
      </span>
      <span className="gg-banner__actions">
        <Link to={path} className="gg-banner__pill" data-main>
          {t("Xem##action")}
        </Link>
        <Link to={`${path}/achievements`} className="gg-banner__pill">
          {t("Thành tựu")}
        </Link>
      </span>
    </div>
  );
}
