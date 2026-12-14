// Tìm kiếm chung (/search?q=&tab=): người dùng và năm loại học liệu, mỗi loại dùng đúng thẻ của nó
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { getApiErrorMessage } from "../api/client";
import { searchAll } from "../api/discoveryApi";
import BackpackGrid from "../components/backpack/BackpackGrid";
import ShelfGrid from "../components/library/ShelfGrid";
import AvatarMark from "../components/profile/AvatarMark";
import { BookGrid, DeckGrid, ScrollGrid } from "../components/resources/ResourceGrids";
import ThematicLoader from "../components/common/ThematicLoader";
import { FEATURES } from "../domain/features";
import { rankById, rankMedal } from "../domain/ranks";
import { displayNameOf, profilePath } from "../domain/username";
import { t } from "../i18n";

// Số mục mỗi loại ở tab "Tất cả"
const PREVIEW = 6;

function UserCard({ user }) {
  const rank = rankById(user.rankTier);
  return (
    <Link to={profilePath(user)} className="gg-card flex h-full items-center gap-3 p-4">
      <AvatarMark user={user} size="lg" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-gg-text">{displayNameOf(user)}</span>
        <span className="block truncate text-xs text-gg-muted">@{user.username}</span>
        <span className="mt-1 flex items-center gap-1.5 text-xs font-bold text-gg-muted">
          <img src={rankMedal(rank.id)} alt="" className="h-5 w-5 object-contain" />
          {t(rank.name)}
        </span>
        <span className="mt-1 block text-xs text-gg-muted">
          {t("{sets} bộ thẻ công khai · {exams} bí kíp công khai", { sets: user.setCount, exams: user.examCount })}
        </span>
      </span>
    </Link>
  );
}

const TYPES = [
  {
    key: "users",
    get label() { return t("Người dùng"); },
    render: (items) => (
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((user) => (
          <li key={user.id}>
            <UserCard user={user} />
          </li>
        ))}
      </ul>
    ),
  },
  { key: "sets", get label() { return FEATURES.decks.label; }, render: (items) => <DeckGrid sets={items} /> },
  { key: "exams", get label() { return FEATURES.scrolls.label; }, render: (items) => <ScrollGrid exams={items} /> },
  { key: "shelves", get label() { return t("Kệ sách"); }, render: (items) => <ShelfGrid shelves={items} /> },
  { key: "books", get label() { return t("Sách điện tử"); }, render: (items) => <BookGrid books={items} /> },
  { key: "backpacks", get label() { return FEATURES.inventory.label; }, render: (items) => <BackpackGrid folders={items} showOwner /> },
];

function Results({ q, results, tab, onTab }) {
  const total = TYPES.reduce((sum, type) => sum + results[type.key].total, 0);
  if (!total) {
    return (
      <div className="gg-empty px-8 py-16 text-center">
        <p className="text-lg font-bold">{t("Không tìm thấy kết quả nào cho: {q}", { q })}</p>
        <p className="mt-2 text-sm text-gg-muted">{t("Thử từ khóa khác hoặc tạo bộ thẻ mới.")}</p>
        <Link to="/create-set" className="gg-btn-primary mt-6 px-5 py-2.5 text-sm">
          {t("Tạo bộ thẻ")}
        </Link>
      </div>
    );
  }

  const tabs = [{ key: "all", label: t("Tất cả"), count: total }, ...TYPES.map((type) => ({ key: type.key, label: type.label, count: results[type.key].total }))];
  const shown = tab === "all" ? TYPES.filter((type) => results[type.key].total) : TYPES.filter((type) => type.key === tab);

  return (
    <>
      <div role="tablist" aria-label={t("Loại kết quả")} className="mb-6 flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--gg-border)]">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={item.key === tab}
            onClick={() => onTab(item.key)}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm font-bold whitespace-nowrap transition-colors ${
              item.key === tab ? "border-gg-accent text-gg-text" : "border-transparent text-gg-muted hover:text-gg-text"
            }`}
          >
            {item.label} <span className="font-mono text-xs">({item.count})</span>
          </button>
        ))}
      </div>

      {shown.map((type) => {
        const { items, total: count } = results[type.key];
        const list = tab === "all" ? items.slice(0, PREVIEW) : items;
        return (
          <section key={type.key} className="mb-10">
            <div className="mb-3 flex items-end justify-between gap-3">
              <h2 className="font-display text-lg font-bold">
                {type.label} <span className="font-mono text-sm text-gg-muted">({count})</span>
              </h2>
              {tab === "all" && count > list.length ? (
                <button type="button" onClick={() => onTab(type.key)} className="text-sm font-semibold text-gg-accent-text hover:underline">
                  {t("Xem tất cả")}
                </button>
              ) : null}
            </div>
            {count ? (
              type.render(list)
            ) : (
              <p className="gg-empty px-6 py-10 text-center text-sm text-gg-muted">{t("Không có kết quả ở mục này.")}</p>
            )}
            {tab !== "all" && count > list.length ? (
              <p className="mt-4 text-center text-sm text-gg-muted">
                {t("Đang hiện {shown} trong {total} kết quả. Gõ cụ thể hơn để thu hẹp.", { shown: list.length, total: count })}
              </p>
            ) : null}
          </section>
        );
      })}
    </>
  );
}

function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").trim();
  const wanted = searchParams.get("tab");
  const tab = TYPES.some((type) => type.key === wanted) ? wanted : "all";
  const [loaded, setLoaded] = useState({ q: "", results: null, error: "" });

  useEffect(() => {
    if (!q) return undefined;
    const controller = new AbortController();
    searchAll(q, controller.signal)
      .then((data) => setLoaded({ q, results: data.results, error: "" }))
      .catch((err) => !controller.signal.aborted && setLoaded({ q, results: null, error: getApiErrorMessage(err) }));
    return () => controller.abort();
  }, [q]);

  const loading = Boolean(q) && loaded.q !== q;
  const onTab = (next) => setSearchParams(next === "all" ? { q } : { q, tab: next }, { replace: true });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-4">
          <h1 className="text-2xl font-extrabold">{t("Kết quả tìm kiếm")}</h1>
          <p className="mt-1 text-sm text-gg-muted [overflow-wrap:anywhere]">
            {q ? (
              <>
                {t("Từ khóa:")}{" "}<span className="font-semibold text-gg-accent-text">“{q}”</span>
              </>
            ) : (
              t("Nhập từ khóa trên thanh tìm kiếm rồi nhấn Enter")
            )}
          </p>
        </header>

        {!q ? (
          <div className="gg-empty px-8 py-16 text-center">
            <Search className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 text-sm text-gg-muted">{t("Chưa có từ khóa tìm kiếm.")}</p>
          </div>
        ) : loading ? (
          <ThematicLoader label={t("Đang tìm kiếm...")} />
        ) : loaded.error ? (
          <p className="text-sm text-gg-danger-text">{loaded.error}</p>
        ) : (
          // Đổi từ khóa thì dựng lại lưới để không giữ trạng thái lưu / xóa của kết quả cũ
          <Results key={q} q={q} results={loaded.results} tab={tab} onTab={onTab} />
        )}
      </div>
    </div>
  );
}

export default SearchResults;
