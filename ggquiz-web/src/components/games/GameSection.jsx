import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import GameCard from "./GameCard";
import { findGame, GAMES } from "./gameCatalog";
import { unlockAudio } from "../../utils/gameAudio";
import { loadRecords } from "../../utils/gameRecords";
import "./games.css";
import ThematicLoader from "../common/ThematicLoader";
import { t } from "../../i18n";
import useHoldBgm from "../../hooks/useHoldBgm";
import { isFeatureLocked } from "../../hooks/useFeatureLock";
import { useUserSettings } from "../../context/UserSettingsContext";
import { openUnlock } from "../shop/unlockStore";
import { checkGameAccess } from "../../api/economyApi";

// Màn chơi của từng trò trong gameCatalog: chỉ tải mã khi người chơi mở
const SCREENS = {
  "bang-bang": lazy(() => import("./bangbang/BangBangGame")),
  "valorant-listen": lazy(() => import("./valorantListen/ValorantListenGame")),
  "wind-blade": lazy(() => import("./windBlade/WindBladeGame")),
  "magic-duel": lazy(() => import("./magicDuel/MagicDuelGame")),
};

/** Khu "Trò chơi luyện 4 kỹ năng": băng chuyền thẻ trò chơi và màn chơi đang mở. */
function GameSection({ setId, cards, sourceLanguage, targetLanguages, isOwner, autoGame, onOpenChange }) {
  // `autoGame`: mở thẳng một trò khi đến từ một chặng trên lộ trình hành trang
  const [chosenId, setActiveId] = useState(() => (cards.length && findGame(autoGame) ? autoGame : null));
  const unlocked = useUserSettings().user?.unlockedFeatures;
  const isLocked = (id) => {
    const lock = findGame(id)?.lock;
    return Boolean(lock) && isFeatureLocked(lock, unlocked);
  };
  // Trò đang khóa thì không mở, kể cả khi đến thẳng từ một chặng hành trang (?game=)
  const activeId = chosenId && !isLocked(chosenId) ? chosenId : null;
  const [records, setRecords] = useState(() => loadRecords(setId));
  const [edges, setEdges] = useState({ start: true, end: false });
  const trackRef = useRef(null);
  const Screen = activeId ? SCREENS[activeId] : null;
  // Trò chơi có tiếng riêng nên nhạc nền tạm dừng
  useHoldBgm(Boolean(activeId));

  function updateEdges() {
    const track = trackRef.current;
    if (!track) return;
    const start = track.scrollLeft <= 4;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }

  useEffect(() => {
    const observer = new ResizeObserver(updateEdges);
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    onOpenChange?.(activeId !== null);
  }, [activeId, onOpenChange]);

  // Đến từ chặng hành trang mà trò còn khóa: hỏi mở khóa ngay
  const autoLock = autoGame && isLocked(autoGame) ? findGame(autoGame).lock : null;
  useEffect(() => {
    if (autoLock) openUnlock(autoLock);
  }, [autoLock]);

  // Rời học phần khi đang chơi (nút Back của trình duyệt) thì báo trang là đã đóng trò chơi
  useEffect(() => () => onOpenChange?.(false), [onOpenChange]);

  function slide(direction) {
    const track = trackRef.current;
    const step = (track.firstElementChild?.offsetWidth || track.clientWidth) + 16;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  /**
   * Mở một trò. Trò có khóa thì hỏi máy chủ trước (quyền thật nằm ở ví trên máy chủ, không ở trình duyệt):
   * máy chủ từ chối thì mở hộp mở khóa; mất mạng thì theo trạng thái đã biết để người học không bị kẹt.
   */
  async function open(id) {
    // Mở âm thanh ngay trong cú bấm, trước mọi lời gọi mạng (trình duyệt chỉ cho mở trong thao tác người dùng)
    unlockAudio();
    const lock = findGame(id)?.lock;
    if (lock) {
      try {
        await checkGameAccess(lock);
      } catch (error) {
        if (error?.response?.status === 403 || error?.response?.status === 401) {
          openUnlock(lock);
          return;
        }
      }
    }
    setActiveId(id);
  }

  const close = useCallback(() => {
    setActiveId(null);
    setRecords(loadRecords(setId));
  }, [setId]);

  return (
    <section className="mb-12" aria-labelledby="gg-games-title">
      <h2 id="gg-games-title" className="text-xl font-bold">
        {t("Nắm vững nội dung học qua các trò chơi")}
      </h2>
      <p className="mt-1 mb-2 text-sm text-gg-muted">
        {t("Luyện toàn diện 4 kỹ năng Nghe, Nói, Đọc, Viết từ chính bộ thẻ của bạn")}
      </p>

      <div className="flex items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          className="gg-tool gg-game-arrow"
          data-sfx
          onClick={() => slide(-1)}
          disabled={edges.start}
          aria-label={t("Trò chơi trước")}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div ref={trackRef} className="gg-game-track" onScroll={updateEdges}>
            {GAMES.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                record={records[game.id]}
                locked={isLocked(game.id)}
                onOpen={() => open(game.id)}
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          className="gg-tool gg-game-arrow"
          data-sfx
          onClick={() => slide(1)}
          disabled={edges.end}
          aria-label={t("Trò chơi tiếp theo")}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {Screen ? (
        <Suspense fallback={<ThematicLoader label={t("Đang chuẩn bị chiến trường...")} />}>
          <Screen
            key={activeId}
            setId={setId}
            cards={cards}
            sourceLanguage={sourceLanguage}
            targetLanguages={targetLanguages}
            isOwner={isOwner}
            onExit={close}
          />
        </Suspense>
      ) : null}
    </section>
  );
}

export default GameSection;
