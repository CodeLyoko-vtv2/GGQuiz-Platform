import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CreateDeck, CreateScroll, Decks, ScrollText, Sparkles } from "../components/icons";
import api, { getApiErrorMessage } from "../api/client";
import { AuthorName } from "../components/profile/UserIdentityBadge";
import { listTextbooks } from "../api/curriculumApi";
import { openAssistant } from "../components/ai/openAssistant";
import BookCatalogCard from "../components/curriculum/BookCatalogCard";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

function AdSpace({ className = "" }) {
  return (
    <div
      className={`gg-cut flex items-center justify-center border-2 border-dashed border-gg-accent/35 bg-gg-surface px-5 py-10 text-center ${className}`}
    >
      <div>
        <p className="text-xs font-bold tracking-[0.2em] text-gg-muted uppercase">Ad Space</p>
        <p className="mt-2 text-sm font-semibold text-gg-muted">{t("Không gian Quảng cáo")}</p>
      </div>
    </div>
  );
}

function Home() {
  const [recents, setRecents] = useState([]);
  const [popularSets, setPopularSets] = useState([]);
  const [popularExams, setPopularExams] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Tải riêng: mục sách điện tử lỗi thì chỉ ẩn mục đó, phần còn lại của trang vẫn hiện
  useEffect(() => {
    let cancelled = false;
    listTextbooks()
      .then((list) => {
        if (!cancelled) setBooks(list.slice(0, 4));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [recentSetsRes, recentExamsRes, allSetsRes, allExamsRes] = await Promise.all([
          api.get("/studysets/dashboard", { params: { filter: "recent" } }),
          api.get("/exams", { params: { filter: "recent" } }),
          api.get("/studysets/dashboard", { params: { filter: "all" } }),
          api.get("/exams", { params: { filter: "all" } }),
        ]);
        if (cancelled) return;

        const sets = (recentSetsRes.data.studySets || []).map((item) => ({
          key: `set-${item.id}`,
          kind: "set",
          title: item.title,
          meta: t("{value} thuật ngữ", { value: item.cardCount || 0 }),
          author: item.user,
          href: `/set/${item.id}`,
          at: new Date(item.viewedAt || item.lastAccessedAt || item.createdAt || 0).getTime(),
        }));
        const exams = (recentExamsRes.data.exams || []).map((item) => ({
          key: `exam-${item.id}`,
          kind: "exam",
          title: item.title,
          meta: t("{value} phút", { value: item.durationMinutes || 45 }),
          author: item.user,
          href: `/exams/${item.id}`,
          at: new Date(item.viewedAt || item.lastAccessedAt || item.createdAt || 0).getTime(),
        }));
        setRecents([...sets, ...exams].sort((a, b) => b.at - a.at).slice(0, 8));
        setPopularSets((allSetsRes.data.studySets || []).slice(0, 6));
        setPopularExams(
          [...(allExamsRes.data.exams || [])]
            .sort((a, b) => (b.attemptCount || 0) + (b.saveCount || 0) - ((a.attemptCount || 0) + (a.saveCount || 0)))
            .slice(0, 6)
        );
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg text-gg-text">
      <div className="mx-auto flex max-w-7xl gap-10 px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <section className="min-w-0 flex-1 space-y-12">
          <article className="gg-hero gg-ornate px-6 py-10 sm:px-10 sm:py-12">
            <div className="max-w-2xl">
              <p className="gg-cut-sm inline-flex items-center gap-1.5 border border-gg-accent/50 bg-gg-accent/15 px-3 py-1 font-display text-[11px] font-bold tracking-[0.2em] uppercase gg-hero__eyebrow">
                <Sparkles className="h-3.5 w-3.5" />
                {t("Thần thú hộ mệnh GGQuiz")}
              </p>
              <h1 className="font-display mt-4 text-3xl font-bold tracking-wide uppercase sm:text-4xl">
                {t("Biến chủ đề và tài liệu thành bài ôn trong ít phút")}
              </h1>
              <p className="mt-3 max-w-xl gg-hero__muted text-sm leading-relaxed sm:text-base">
                {t("Cho Thần thú hộ mệnh biết bạn đang học gì, hoặc gửi kèm tệp, ảnh, đường link — nhận ngay bộ thẻ hay bí kíp để luyện tập.")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => openAssistant("studyset")} className="gg-btn-primary px-6 py-2.5 text-sm">
                  <CreateDeck className="h-5 w-5" />
                  {FEATURES.createDeck.label}
                </button>
                <button type="button" onClick={() => openAssistant("exam")} className="gg-btn px-5 py-2.5 text-sm">
                  <CreateScroll className="h-5 w-5" />
                  {FEATURES.createScroll.label}
                </button>
              </div>
            </div>
          </article>

          <div>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Học tiếp")}</h2>
              <Link to="/inventory" className="text-sm font-semibold text-gg-accent hover:text-gg-text">
                {FEATURES.inventory.label}
              </Link>
            </div>
            {loading ? (
              <ThematicLoader label={t("Đang tải...")} />
            ) : error ? (
              <p className="text-sm text-rose-600">{error}</p>
            ) : recents.length === 0 ? (
              <p className="gg-card px-5 py-8 text-sm text-gg-muted">
                {t("Chưa có hoạt động gần đây.")}{" "}
                <Link to="/create-set" className="font-semibold text-gg-accent">
                  {t("Tạo bộ thẻ")}
                </Link>
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {recents.map((item) => (
                  <div key={item.key} className="gg-card relative flex items-center gap-3 px-4 py-3.5">
                    <Link to={item.href} aria-label={item.title} className="absolute inset-0" />
                    <span className="gg-cut-sm flex h-11 w-11 shrink-0 items-center justify-center bg-gg-accent/15 text-gg-accent">
                      {item.kind === "exam" ? (
                        <ScrollText className="h-5 w-5" />
                      ) : (
                        <Decks className="h-5 w-5" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-gg-text">{item.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-gg-muted">
                        {item.meta} · <AuthorName user={item.author} fallback={t("Bạn")} />
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Top bí kíp & bộ thẻ")}</h2>
            </div>
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <p className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">{t("Bộ thẻ")}</p>
                <div className="space-y-2">
                  {popularSets.map((item) => (
                    <Link
                      key={item.id}
                      to={`/set/${item.id}`}
                      className="gg-card flex items-center justify-between px-4 py-3.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-gg-text">{item.title}</span>
                        <span className="mt-0.5 block text-xs text-gg-muted">
                          {item.cardCount || 0}{" "}{t("thuật ngữ")}
                        </span>
                      </span>
                      <Decks className="h-4 w-4 shrink-0 text-gg-accent" />
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">{t("Bí kíp")}</p>
                <div className="space-y-2">
                  {popularExams.map((item) => (
                    <Link
                      key={item.id}
                      to={`/exams/${item.id}`}
                      className="gg-card flex items-center justify-between px-4 py-3.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-gg-text">{item.title}</span>
                        <span className="mt-0.5 block text-xs text-gg-muted">
                          {item.attemptCount || 0}{" "}{t("lượt làm ·")}{" "}{item.durationMinutes || 45}{" "}{t("phút")}
                        </span>
                      </span>
                      <ScrollText className="h-4 w-4 shrink-0 text-gg-accent" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {books.length ? (
            <div>
              <div className="mb-4 flex items-end justify-between">
                <h2 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Khám phá sách điện tử")}</h2>
                <Link to="/curriculum" className="text-sm font-semibold text-gg-accent hover:text-gg-text">
                  {t("Xem tất cả")}
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {books.map((book) => (
                  <li key={book.id}>
                    <BookCatalogCard book={book} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="lg:hidden">
            <AdSpace className="min-h-52" />
          </div>
        </section>

        <aside className="hidden w-[280px] shrink-0 self-start lg:sticky lg:top-20 lg:block">
          <AdSpace className="min-h-[min(560px,calc(100vh-6rem))]" />
        </aside>
      </div>
    </div>
  );
}

export default Home;
