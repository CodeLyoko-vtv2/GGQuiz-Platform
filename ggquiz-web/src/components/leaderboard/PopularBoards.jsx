// Năm bảng học liệu được yêu thích, mỗi mục kèm thứ hạng và số liệu thật
import { useState } from "react";
import { Link } from "react-router-dom";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import BackpackGrid from "../backpack/BackpackGrid";
import ShelfGrid from "../library/ShelfGrid";
import { BookGrid, DeckGrid, ScrollGrid } from "../resources/ResourceGrids";

const FIRST = 6;

const BOARDS = [
  {
    key: "sets",
    get title() { return t("Bộ thẻ được yêu thích"); },
    feature: FEATURES.decks,
    metrics: (m) => t("{completions} hoàn thành · {views} xem · {saves} lưu · {shares} chia sẻ", m),
    render: (items, tagFor) => <DeckGrid sets={items} tagFor={tagFor} />,
  },
  {
    key: "exams",
    get title() { return t("Bí kíp được luyện nhiều"); },
    feature: FEATURES.scrolls,
    metrics: (m) => t("{attempts} lượt thi · {downloads} tải · {views} xem · {saves} lưu · {shares} chia sẻ", m),
    render: (items, tagFor) => <ScrollGrid exams={items} tagFor={tagFor} />,
  },
  {
    key: "shelves",
    get title() { return t("Kệ sách nổi bật"); },
    feature: FEATURES.library,
    metrics: (m) => t("{books} sách · {views} xem · {saves} lưu · {shares} chia sẻ", m),
    render: (items, tagFor) => <ShelfGrid shelves={items} badgeFor={tagFor} />,
  },
  {
    key: "books",
    get title() { return t("Sách điện tử được đọc nhiều"); },
    feature: FEATURES.library,
    metrics: (m) => t("{finished} đọc xong · {views} xem · {saves} lưu · {shares} chia sẻ", m),
    render: (items, tagFor) => <BookGrid books={items} tagFor={tagFor} />,
  },
  {
    key: "backpacks",
    get title() { return t("Hành trang được chinh phục"); },
    feature: FEATURES.inventory,
    metrics: (m) => t("{completions} chinh phục · {views} xem · {saves} lưu · {shares} chia sẻ", m),
    render: (items, tagFor) => <BackpackGrid folders={items} badgeFor={tagFor} showOwner />,
  },
];

function Board({ board, rows }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? rows : rows.slice(0, FIRST);
  const places = new Map(rows.map((row, index) => [row.item.id, { place: index + 1, metrics: row.metrics }]));
  const tagFor = (item) => {
    const entry = places.get(item.id);
    const text = board.metrics(entry.metrics);
    return (
      <span className="gg-boardtag" title={text}>
        <b>#{entry.place}</b>
        <span>{text}</span>
      </span>
    );
  };

  return (
    <section aria-labelledby={`board-${board.key}`}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id={`board-${board.key}`} className="font-display text-2xl font-bold tracking-wide text-gg-text uppercase">
          {board.title}
        </h2>
        <Link to={board.feature.path} className="shrink-0 text-sm font-semibold text-gg-accent-text hover:underline">
          {t("Xem tất cả")}
        </Link>
      </div>
      {board.render(shown.map((row) => row.item), tagFor)}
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

function PopularBoards({ data }) {
  return (
    <div className="space-y-12">
      {BOARDS.map((board) =>
        data[board.key]?.length ? <Board key={board.key} board={board} rows={data[board.key]} /> : null
      )}
    </div>
  );
}

export default PopularBoards;
