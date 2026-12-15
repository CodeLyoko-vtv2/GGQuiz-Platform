// Một dòng của bảng từ hạng 4 (styles/leaderboard.css): tiết chế hơn hẳn bục vinh quang, không có âm thanh.
// Cả dòng là một liên kết tới trang cá nhân; bên phải là nhân vật của người đó đứng trên vầng hào quang.
import { Link } from "react-router-dom";
import { achievementByKey, achievementName } from "../../domain/achievements";
import { rankById, rankMedal } from "../../domain/ranks";
import { displayNameOf, profilePath } from "../../domain/username";
import { intlLocale, t } from "../../i18n";
import AgentFigure from "../common/AgentFigure";
import AvatarMark from "../profile/AvatarMark";

/** `metric`: "xp" (tổng) hoặc "weeklyXp" (bảng tuần). */
function PlayerRow({ player, mine = false, found = false, metric = "xp" }) {
  const rank = rankById(player.rankTier);
  const badge = player.achievement && achievementByKey(player.achievement);
  const score = Number(player[metric] || 0).toLocaleString(intlLocale());

  return (
    <Link to={profilePath(player)} className="gg-banner" data-mine={mine || undefined} data-found={found || undefined}>
      <span className="gg-banner__place">{player.position}</span>
      <span className="gg-banner__avatar">
        <AvatarMark user={player} size="lg" />
        <img src={rankMedal(rank.id)} alt="" className="gg-banner__medal" />
      </span>
      <span className="gg-banner__info">
        <span className="gg-banner__names">
          <span className="truncate font-bold text-gg-text">{displayNameOf(player)}</span>
          <span className="truncate text-xs text-gg-muted">@{player.username}</span>
          {mine ? <span className="gg-banner__you">{t("Bạn")}</span> : null}
          {badge ? (
            <span className="gg-banner__title" data-rarity={badge.rarity}>
              {achievementName(badge)}
            </span>
          ) : null}
        </span>
        <span className="flex min-w-0 items-center gap-x-1.5 text-xs font-bold whitespace-nowrap text-gg-muted">
          <img src={rankMedal(rank.id)} alt="" className="h-5 w-5 object-contain" />
          <span className="truncate">{t(rank.name)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">
            {metric === "weeklyXp" ? t("+{xp} XP tuần này", { xp: score }) : `${score} XP`}
          </span>
        </span>
      </span>
      <AgentFigure
        agentId={player.selectedAgent}
        pedestal={player.equippedCosmetics?.pedestal}
        className="gg-banner__figure"
      />
    </Link>
  );
}

export default PlayerRow;
