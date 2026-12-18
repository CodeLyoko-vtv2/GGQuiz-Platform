// Năm bảng học liệu ở Đại sảnh huyền thoại, mỗi mục kèm thứ hạng; số liệu nằm ngay trên thẻ.
// `title` là tên sử thi của bảng, `kind` là tên thường của loại học liệu hiện dưới tiêu đề.
// Bộ lọc "Mọi thời đại" / "Thịnh hành 7 ngày" đổi cả năm bảng cùng lúc.
import { useState } from "react";
import { Link } from "react-router-dom";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import BackpackGrid from "../backpack/BackpackGrid";
import ShelfGrid from "../library/ShelfGrid";
import { BookGrid, DeckGrid, ScrollGrid } from "../resources/ResourceGrids";
import PeriodTabs from "../common/PeriodTabs";

const FIRST = 6;

const PERIODS = [
  { id: "all", get label() { return t("Mọi thời đại"); } },
  { id: "7d", get label() { return t("Thịnh hành 7 ngày"); } },
];

const BOARDS = [
  {
    key: "sets",
    get title() { return t("Cỗ bài ma pháp trứ danh"); },
    get kind() { return FEATURES.decks.label; },
    feature: FEATURES.decks,
    render: (items, tagFor) => <DeckGrid sets={items} tagFor={tagFor} />,
  },
  {
    key: "exams",
    get title() { return t("Bí kíp ngự long thử lửa"); },
    get kind() { return FEATURES.scrolls.label; },
    feature: FEATURES.scrolls,
    render: (items, tagFor) => <ScrollGrid exams={items} tagFor={tagFor} />,
  },
  {
    key: "shelves",
    get title() { return t("Tàng thư các phép thuật"); },
    get kind() { return t("Kệ sách"); },
    feature: FEATURES.library,
    render: (items, tagFor) => <ShelfGrid shelves={items} badgeFor={tagFor} />,
  },
  {
    key: "books",
    get title() { return t("Mật thư cổ đại được nghiền ngẫm"); },
    get kind() { return t("Sách"); },
    feature: FEATURES.library,
    render: (items, tagFor) => <BookGrid books={items} tagFor={tagFor} />,
  },
  {
    key: "backpacks",
    get title() { return t("Hành trình viễn chinh huyền thoại"); },
    get kind() { return FEATURES.inventory.label; },
    feature: FEATURES.inventory,
    render: (items, tagFor) => <BackpackGrid folders={items} badgeFor={tagFor} />,
  },
];

function Board({ board, rows }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? rows : rows.slice(0, FIRST);
  const places = new Map(rows.map((row, index) => [row.item.id, index + 1]));
  const tagFor = (item) => (
    <span className="gg-boardtag">
      <b>#{places.get(item.id)}</b>
    </span>
  );

  return (
    <section aria-labelledby={`board-${board.key}`}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`board-${board.key}`} className="font-display text-2xl font-bold tracking-wide text-gg-text uppercase">
            {board.title}
          </h2>
          {/* Tên thường của loại học liệu, để nhận ra bảng này xếp hạng thứ gì */}
          <p className="mt-0.5 text-xs font-semibold tracking-widest text-gg-accent-text uppercase">{board.kind}</p>
        </div>
        <Link to={board.feature.path} className="shrink-0 text-sm font-semibold text-gg-accent-text hover:underline">
          {t("Xem tất cả")}
        </Link>
      </div>
      {rows.length ? (
        board.render(shown.map((row) => row.item), tagFor)
      ) : (
        <p className="gg-empty px-6 py-10 text-center text-sm text-gg-muted">
          {t("Chưa có mục công khai nào để xếp hạng.")}
        </p>
      )}
      {rows.length > FIRST ? (
        <div className="mt-4 text-center">
          <button type="button" className="gg-btn px-4 py-2 text-sm" onClick={() => setExpanded((value) => !value)}>
            {expanded ? t("Thu gọn") : t("Xem thêm hạng {from} – {to}", { from: FIRST + 1, to: rows.length })}
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** `data`: kết quả của bộ lọc `period` (null khi đang tải); `children`: thông báo đang tải hoặc lỗi. */
function PopularBoards({ data, period, onPeriod, children }) {
  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gg-muted">
          {period === "7d"
            ? t("Xếp theo lượt học, xem, lưu và chia sẻ trong 7 ngày gần nhất")
            : t("Xếp theo tổng lượt học, xem, lưu và chia sẻ từ trước tới nay")}
        </p>
        <PeriodTabs options={PERIODS} value={period} onChange={onPeriod} label={t("Bảng học liệu")} />
      </div>
      {children}
      {/* Đổi bộ lọc thì dựng lại các bảng để "Xem thêm" thu về như cũ */}
      {data ? BOARDS.map((board) => <Board key={`${period}-${board.key}`} board={board} rows={data[board.key] || []} />) : null}
    </div>
  );
}

export default PopularBoards;
