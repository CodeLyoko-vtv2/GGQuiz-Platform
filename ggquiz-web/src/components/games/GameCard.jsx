import { Play, Trophy } from "lucide-react";
import GameArt from "./GameArt";
import FeatureLockOverlay from "../shop/FeatureLockOverlay";
import { formatScore } from "../../utils/gameRecords";
import { t } from "../../i18n";

/** Thẻ chọn trò chơi: tấm banner chữ nhật (chữ bên trái, tranh bên phải), khung theo phong cách giao diện. */
export default function GameCard({ game, record, locked = false, onOpen }) {
  const Icon = game.icon;

  return (
    // Lớp khóa là anh em của nút: phần thẻ bên dưới không bấm hay nhận tiêu điểm được
    <div className="gg-missionslot">
    <button
      type="button"
      className="gg-hero gg-ornate gg-mission"
      data-game={game.id}
      data-sfx="hover"
      inert={locked}
      onClick={onOpen}
    >
      <span className="gg-mission__body">
        <span className="gg-hero__eyebrow flex items-center gap-1.5 text-[11px] font-bold tracking-widest uppercase">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {game.skill}
        </span>
        <span className="font-display text-lg leading-tight font-bold uppercase">{game.name}</span>
        <span className="gg-hero__muted line-clamp-3 text-xs">{game.tagline}</span>
        <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
          <span className="gg-btn-primary px-3 py-1.5 text-xs">
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {t("Chơi ngay")}
          </span>
          {record ? (
            <span className="flex items-center gap-1 text-xs font-bold">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Kỷ lục {formatScore}", { formatScore: formatScore(record.score) })}
            </span>
          ) : null}
        </span>
      </span>
      <span className="gg-mission__art" aria-hidden="true">
        <GameArt gameId={game.id} />
      </span>
    </button>
      {locked ? <FeatureLockOverlay feature={game.lock} /> : null}
    </div>
  );
}
