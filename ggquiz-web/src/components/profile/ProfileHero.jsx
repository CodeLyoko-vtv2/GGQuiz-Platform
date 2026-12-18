import { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import { DialogFallback } from "../common/LazyMount";
import { Cake, Lock, Trophy } from "lucide-react";
import ShareButton from "../share/ShareButton";
import ReportUserButton from "../support/ReportUserButton";
import { useUserSettings } from "../../context/UserSettingsContext";
import { pedestalTier } from "../../domain/leaderboard";
import { rankMedal, rankProgress } from "../../domain/ranks";
import { intlLocale, t } from "../../i18n";
import MedalEmblem from "../leaderboard/MedalEmblem";
import AgentStage from "./AgentStage";
import AvatarMark from "./AvatarMark";
import UserIdentityBadge from "./UserIdentityBadge";

const RankGuideModal = lazy(() => import("../rewards/RankGuideModal"));

/** Ngày sinh là ngày lịch (0 giờ UTC) nên hiển thị theo UTC, không quy đổi múi giờ. */
const birthText = (value) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString(intlLocale(), { timeZone: "UTC" });

/** Đầu trang hồ sơ: danh tính bên trái, agent trên bệ đá ở giữa, hạng và XP bên phải. */
function ProfileHero({ person, isOwner, position }) {
  const { openModal } = useUserSettings();
  const [showRanks, setShowRanks] = useState(false);
  const xp = person.xp || 0;
  const { rank, next, ratio, remaining } = rankProgress(xp);
  const number = (value) => value.toLocaleString(intlLocale());
  const tier = pedestalTier(position);

  return (
    <header className="gg-profilehero" data-rank={rank.id}>
      <div className="gg-profilehero__identity">
        <div className="flex items-center gap-4">
          <AvatarMark user={person} size="xl" />
          <UserIdentityBadge user={person} size="lg" copyable as="h1" />
        </div>
        {person.dateOfBirth ? (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm font-medium text-gg-muted">
            <Cake className="h-4 w-4 text-gg-accent" />
            {t("Ngày sinh: {date}", { date: birthText(person.dateOfBirth) })}
            {person.isDobPublic ? null : (
              <span className="inline-flex items-center gap-1 border border-gg-border px-1.5 py-0.5 text-[11px] font-bold">
                <Lock className="h-3 w-3" /> {t("Riêng tư")}
              </span>
            )}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {isOwner ? (
            <button type="button" onClick={() => openModal("settings")} className="gg-btn-primary px-4 py-2 text-sm">
              {t("Chỉnh sửa hồ sơ")}
            </button>
          ) : null}
          <ShareButton
            type="profile"
            resourceId={person.id}
            linkKey={person.username}
            title={person.displayName}
            className="gg-btn px-3 py-1.5 text-sm"
          />
          {isOwner ? null : <ReportUserButton username={person.username} />}
        </div>
      </div>

      <AgentStage
        agentId={person.selectedAgent}
        rankTier={rank.id}
        position={position}
        pedestal={person.equippedCosmetics?.pedestal}
      />

      <div className="gg-profilehero__rank">
        {/* Bấm vào khối hạng để xem lộ trình Rank & XP */}
        <button
          type="button"
          data-sfx
          onClick={() => setShowRanks(true)}
          title={t("Xem lộ trình Rank & XP")}
          className="gg-rankrow flex w-full cursor-pointer flex-col items-center text-center"
        >
          <img src={rankMedal(rank.id)} alt="" className="gg-profilehero__medal" />
          <span className="font-display text-3xl font-bold text-gg-text uppercase">{t(rank.name)}</span>
          <span className="font-mono text-sm font-bold text-gg-muted">{number(xp)} XP</span>
          <span
            className="gg-xpbar mt-3 block w-full"
            role="progressbar"
            aria-label={t("Tiến độ lên hạng")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(ratio * 100)}
          >
            <span style={{ width: `${Math.max(2, ratio * 100)}%` }} />
          </span>
          <span className="mt-2 text-xs font-medium text-gg-muted">
            {next
              ? t("Còn {amount} XP nữa lên {rank}", { amount: number(remaining), rank: t(next.name) })
              : t("Bạn đang ở hạng cao nhất")}
          </span>
          <span className="mt-1 text-[11px] font-bold tracking-wide text-(--gg-accent-text) uppercase">
            {t("Xem lộ trình Rank & XP")}
          </span>
        </button>
        {showRanks ? (
          <Suspense fallback={<DialogFallback />}>
            <RankGuideModal person={person} own={isOwner} onClose={() => setShowRanks(false)} />
          </Suspense>
        ) : null}
        {position ? (
          <Link to="/" data-sfx className="gg-standing" data-tier={tier}>
            {tier === "standard" ? (
              <Trophy className="h-5 w-5 text-gg-accent" />
            ) : (
              <MedalEmblem place={position} className="h-9 w-8" />
            )}
            {t("Hạng #{position} Toàn Server", { position: number(position) })}
          </Link>
        ) : null}
      </div>
    </header>
  );
}

export default ProfileHero;
