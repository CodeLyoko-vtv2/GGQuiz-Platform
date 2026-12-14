import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Decks } from "../components/icons";
import api, { getApiErrorMessage, getStoredUser } from "../api/client";
import DeckStack from "../components/flashcards/DeckStack";
import LibraryFilterDropdown from "../components/LibraryFilterDropdown";
import QuickCreateMenu from "../components/common/QuickCreateMenu";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import HudDivider from "../components/common/HudDivider";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";
import useZoomOpen from "../hooks/useZoomOpen";
import { playUiSound } from "../utils/uiSound";
import TourButton from "../components/tour/TourButton";
import useAutoTour from "../components/tour/useAutoTour";
import LocalSearch from "../components/common/LocalSearch";
import NoMatch from "../components/common/NoMatch";
import useTermMatches from "../hooks/useTermMatches";
import { authorFields, matcher } from "../domain/textSearch";

function FlashcardDashboard() {
  const [filter, setFilter] = useState("all");
  const [studySets, setStudySets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const termMatches = useTermMatches(query);
  const myId = getStoredUser()?.id;
  const navigate = useNavigate();
  const { opening, open: zoomOpen } = useZoomOpen({ duration: 440, maxScale: 1.9 });

  useAutoTour("decks", !loading);

  const openSet = (set, element) => {
    if (opening) return;
    playUiSound("dive");
    zoomOpen(set.id, element, () => navigate(`/set/${set.id}`, { state: { fromZoom: true } }));
  };

  useEffect(() => {
    let cancelled = false;

    const fetchSets = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/studysets/dashboard", {
          params: { filter },
        });
        if (!cancelled) {
          setStudySets(data.studySets || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err));
          setStudySets([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSets();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const patchSet = (setId, patch) =>
    setStudySets((list) => list.map((item) => (item.id === setId ? { ...item, ...patch } : item)));
  const removeSet = (setId) => setStudySets((list) => list.filter((item) => item.id !== setId));

  // Ở bộ lọc "Đã lưu", thẻ vừa bỏ lưu được ẩn đi; lưu lỗi thì tự hiện lại
  const filtered = filter === "saved" ? studySets.filter((item) => item.isSaved) : studySets;
  const matches = matcher(query);
  const visibleSets = query
    ? filtered.filter((set) => matches(set.title, set.description, ...authorFields(set.user)) || termMatches.ids.has(set.id))
    : filtered;

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      {/* Header */}
      <header className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {FEATURES.decks.label}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t("Khám phá bộ thẻ từ cộng đồng, lưu lại những bộ hữu ích, ôn lại những gì bạn vừa xem và tự do sáng tạo bộ thẻ của riêng mình — học nhanh hơn mỗi ngày.")}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-stretch gap-2">
          <TourButton id="decks" />
          <div className="flex flex-col" data-tour="deck-create">
            <QuickCreateMenu
              tool="studyset"
              className="flex flex-col"
              buttonClassName="gg-btn-primary px-5 py-3 text-sm"
            />
          </div>
        </div>
      </header>

      {/* Filter */}
      <HudDivider className="mx-auto mt-6 max-w-6xl" />
      <div className="mx-auto mt-4 flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <LibraryFilterDropdown value={filter} onChange={setFilter} />
        <LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên, mô tả, thuật ngữ, tác giả...")} />
      </div>

      {/* Grid */}
      <div className="mx-auto mt-6 max-w-6xl" data-tour="deck-list">
        {loading && (
          <ThematicLoader label={t("Đang tải bộ thẻ...")} />
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {!loading && !error && query && visibleSets.length === 0 && filtered.length > 0 &&
          (termMatches.pending ? <ThematicLoader label={t("Đang tìm kiếm...")} /> : <NoMatch query={query} />)}

        {!loading && !error && filtered.length === 0 && (
          <div className="gg-empty px-6 py-14 text-center">
            <Decks className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-800">
              {filter === "saved" && t("Bạn chưa lưu bộ thẻ nào")}
              {filter === "recent" && t("Chưa có lịch sử xem gần đây")}
              {filter === "created" && t("Bạn chưa tạo bộ thẻ nào")}
              {filter === "all" && t("Chưa có bộ thẻ nào trong hệ thống")}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {filter === "created" || filter === "all"
                ? t("Hãy tạo bộ thẻ đầu tiên để bắt đầu học.")
                : t("Duyệt mục Tất cả và lưu hoặc mở bộ thẻ bạn quan tâm.")}
            </p>
            {(filter === "created" || filter === "all") && (
              <QuickCreateMenu
                tool="studyset"
                className="mt-5 inline-block"
                buttonClassName="gg-btn-primary px-4 py-2.5 text-sm"
              />
            )}
          </div>
        )}

        {!loading && !error && visibleSets.length > 0 && (
          <ul className="grid grid-cols-1 gap-x-7 gap-y-8 px-1 pt-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSets.map((set, index) => (
              <DeckStack
                key={set.id}
                tourId={index === 0 ? "deck-first" : undefined}
                set={set}
                index={index}
                opening={opening}
                onOpen={openSet}
                renderMenu={(onOpenChange) => (
                  <ResourceActionDropdown
                    type="studyset"
                    resource={set}
                    isOwner={Boolean(myId) && Number(myId) === set.userId}
                    onChange={(patch) => patchSet(set.id, patch)}
                    onDeleted={() => removeSet(set.id)}
                    onOpenChange={onOpenChange}
                  />
                )}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default FlashcardDashboard;
