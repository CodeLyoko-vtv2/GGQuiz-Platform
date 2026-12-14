// Đại sảnh huyền thoại: màn hình đầu là bảng xếp hạng người học, bên dưới là học tiếp và các bảng học liệu
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CreateDeck, CreateScroll, Decks, ScrollText } from "../components/icons";
import api, { getApiErrorMessage } from "../api/client";
import { getPopularResources, getTopPlayers } from "../api/discoveryApi";
import { openAssistant } from "../components/ai/openAssistant";
import AdSpace from "../components/common/AdSpace";
import HudDivider from "../components/common/HudDivider";
import ThematicLoader from "../components/common/ThematicLoader";
import { PlayerRow, Podium } from "../components/leaderboard/Leaderboard";
import PopularBoards from "../components/leaderboard/PopularBoards";
import { AuthorName } from "../components/profile/UserIdentityBadge";
import { useUserSettings } from "../context/UserSettingsContext";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";

/** { data, error } của một lời gọi; mỗi khối của trang tải riêng nên lỗi khối này không che khối khác. */
function useLoaded(load) {
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setState({ data, error: "" }))
      .catch((err) => !cancelled && setState({ data: null, error: getApiErrorMessage(err) }));
    return () => {
      cancelled = true;
    };
  }, [load]);
  return state;
}

/** Bộ thẻ và bí kíp mở gần đây nhất, trộn theo thời gian. */
async function loadRecents() {
  const [sets, exams] = await Promise.all([
    api.get("/studysets/dashboard", { params: { filter: "recent" } }),
    api.get("/exams", { params: { filter: "recent" } }),
  ]);
  const at = (item) => new Date(item.viewedAt || item.lastAccessedAt || item.createdAt || 0).getTime();
  return [
    ...(sets.data.studySets || []).map((item) => ({ item, kind: "set", at: at(item) })),
    ...(exams.data.exams || []).map((item) => ({ item, kind: "exam", at: at(item) })),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 8);
}

function Ranking() {
  const { user } = useUserSettings();
  const { data, error } = useLoaded(getTopPlayers);

  return (
    <section className="gg-hall" aria-labelledby="hall-title">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="hall-title" className="font-display text-3xl font-bold tracking-wide text-gg-text uppercase">
            {FEATURES.home.label}
          </h1>
          <p className="text-sm text-gg-muted">{t("Bảng xếp hạng người học theo hạng và XP")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openAssistant("studyset")} className="gg-btn-primary px-4 py-2 text-sm">
            <CreateDeck className="h-5 w-5" />
            {FEATURES.createDeck.label}
          </button>
          <button type="button" onClick={() => openAssistant("exam")} className="gg-btn px-4 py-2 text-sm">
            <CreateScroll className="h-5 w-5" />
            {FEATURES.createScroll.label}
          </button>
        </div>
      </header>
      <HudDivider />
      {error ? (
        <p className="text-sm text-gg-danger-text">{error}</p>
      ) : !data ? (
        <ThematicLoader size="section" label={t("Đang tải bảng xếp hạng...")} />
      ) : (
        <>
          <Podium players={data.players} />
          <ol className="gg-hall__list" aria-label={t("Từ hạng 4")}>
            {data.players.slice(3).map((player) => (
              <li key={player.id}>
                <PlayerRow player={player} mine={player.id === user?.id} />
              </li>
            ))}
          </ol>
          {data.me ? (
            <div aria-label={t("Vị trí của bạn")}>
              <PlayerRow player={data.me} mine />
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

function ContinueLearning() {
  const { data, error } = useLoaded(loadRecents);

  return (
    <section>
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-display text-2xl font-bold tracking-wide text-gg-text uppercase">{t("Học tiếp")}</h2>
        <Link to="/inventory" className="text-sm font-semibold text-gg-accent-text hover:underline">
          {FEATURES.inventory.label}
        </Link>
      </div>
      {error ? (
        <p className="text-sm text-gg-danger-text">{error}</p>
      ) : !data ? (
        <ThematicLoader label={t("Đang tải...")} />
      ) : data.length === 0 ? (
        <p className="gg-card px-5 py-8 text-sm text-gg-muted">
          {t("Chưa có hoạt động gần đây.")}{" "}
          <Link to="/create-set" className="font-semibold text-gg-accent">
            {t("Tạo bộ thẻ")}
          </Link>
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.map(({ item, kind }) => (
            <div key={`${kind}-${item.id}`} className="gg-card relative flex items-center gap-3 px-4 py-3.5">
              <Link to={kind === "exam" ? `/exams/${item.id}` : `/set/${item.id}`} aria-label={item.title} className="absolute inset-0" />
              <span className="gg-cut-sm flex h-11 w-11 shrink-0 items-center justify-center bg-gg-accent/15 text-gg-accent">
                {kind === "exam" ? <ScrollText className="h-5 w-5" /> : <Decks className="h-5 w-5" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-gg-text">{item.title}</span>
                <span className="mt-0.5 block truncate text-xs text-gg-muted">
                  {kind === "exam"
                    ? t("{value} phút", { value: item.durationMinutes || 45 })
                    : t("{value} thuật ngữ", { value: item.cardCount || 0 })}{" "}
                  · <AuthorName user={item.user} fallback={t("Bạn")} />
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function Popular() {
  const { data, error } = useLoaded(getPopularResources);
  if (error) return <p className="text-sm text-gg-danger-text">{error}</p>;
  if (!data) return <ThematicLoader size="section" label={t("Đang tải...")} />;
  return <PopularBoards data={data} />;
}

function Home() {
  return (
    <div className="bg-gg-bg text-gg-text">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <Ranking />
        <div className="gg-launcher-clear space-y-12 pt-8 pb-8">
          <ContinueLearning />
          <Popular />
          <AdSpace className="min-h-52" />
        </div>
      </div>
    </div>
  );
}

export default Home;
