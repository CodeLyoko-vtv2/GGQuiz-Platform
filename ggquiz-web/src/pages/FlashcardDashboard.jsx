import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Eye, Decks, User } from "../components/icons";
import api, { getApiErrorMessage, getStoredUser } from "../api/client";
import { AuthorName } from "../components/profile/UserIdentityBadge";
import LibraryFilterDropdown from "../components/LibraryFilterDropdown";
import QuickCreateMenu from "../components/common/QuickCreateMenu";
import ResourceActionMenu from "../components/common/ResourceActionMenu";
import StatBadge from "../components/common/StatBadge";
import CardArt from "../components/common/CardArt";
import HudDivider from "../components/common/HudDivider";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

function FlashcardDashboard() {
  const [filter, setFilter] = useState("all");
  const [studySets, setStudySets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const myId = getStoredUser()?.id;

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
  const visibleSets = filter === "saved" ? studySets.filter((item) => item.isSaved) : studySets;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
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
        <QuickCreateMenu
          tool="studyset"
          className="flex shrink-0 flex-col"
          buttonClassName="gg-btn-primary px-5 py-3 text-sm"
        />
      </header>

      {/* Filter */}
      <HudDivider className="mx-auto mt-6 max-w-6xl" />
      <div className="mx-auto mt-4 max-w-6xl">
        <LibraryFilterDropdown value={filter} onChange={setFilter} />
      </div>

      {/* Grid */}
      <div className="mx-auto mt-6 max-w-6xl">
        {loading && (
          <ThematicLoader label={t("Đang tải bộ thẻ...")} />
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {!loading && !error && visibleSets.length === 0 && (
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSets.map((set, index) => (
              <div key={set.id} className="relative flex">
              <div className="gg-agent group relative flex min-w-0 flex-1 flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-purple-200 hover:shadow-md">
                  <CardArt index={index} kind="DECK" icon={Decks} />
                  <Link to={`/set/${set.id}`} aria-label={set.title} className="absolute inset-0" />
                <h2 className="pr-10 text-base font-bold leading-snug [overflow-wrap:anywhere] text-slate-900 group-hover:text-purple-800">
                  {set.title}
                </h2>
                {set.description ? (
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">
                    {set.description}
                  </p>
                ) : (
                  <p className="mt-1.5 text-sm italic text-slate-400">
                    {t("Chưa có mô tả")}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-slate-500">
                  <StatBadge icon={Decks} value={set.cardCount} label={t("thuật ngữ")} />
                  <StatBadge icon={Eye} value={set.viewCount} label={t("lượt xem")} />
                  <StatBadge icon={Bookmark} value={set.saveCount} label={t("lượt lưu")} active={set.isSaved} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <p className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                    <User className="h-3.5 w-3.5 shrink-0" />
                    <AuthorName user={set.user} className="truncate" />
                  </p>
                  <span className="shrink-0 text-sm font-semibold text-purple-600 transition group-hover:text-purple-700">
                    {t("Xem chi tiết ➔")}
                  </span>
                </div>
              </div>
              <div className="gg-agent-menu absolute top-3 right-3">
                <ResourceActionMenu
                  type="studyset"
                  resource={set}
                  isOwner={Boolean(myId) && Number(myId) === set.userId}
                  onChange={(patch) => patchSet(set.id, patch)}
                  onDeleted={() => removeSet(set.id)}
                />
              </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default FlashcardDashboard;
