import { useState } from "react";
import { X } from "lucide-react";
import { listTextbooks } from "../../api/curriculumApi";
import { BattleGear, BookOpen } from "../icons";
import { MaterialList, MaterialRow } from "./MaterialList";
import useMaterials from "./useMaterials";
import { gradeLabel } from "../../domain/dataLabels";
import { readPageRange } from "../../domain/pageRange";
import { t } from "../../i18n";

const inputClass =
  "w-20 border border-gg-border bg-gg-input px-2 py-1.5 text-center text-sm text-gg-text outline-none focus:border-gg-accent";

const rangeText = (stage, book) =>
  stage.pageFrom ? t("Trang {from} → {to}", { from: stage.pageFrom, to: stage.pageTo ?? (book.totalPages || "…") }) : t("Cả cuốn sách");

/** Ô nhập phạm vi trang của một cuốn sách và các phạm vi đã trang bị. */
function RangeForm({ book, stages, onEquip, onUnequip, busy }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    const range = readPageRange(from, to, book.totalPages);
    setError(range.error);
    if (range.error) return;
    const stage = { itemType: "TEXTBOOK", refId: book.id, pageFrom: range.from, pageTo: range.to };
    if (await onEquip(stage)) {
      setFrom("");
      setTo("");
    }
  };

  const field = (value, onChange, label, placeholder) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-gg-text">
      {label}
      <input
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );

  return (
    <form onSubmit={submit} className="border border-t-0 border-gg-border bg-gg-surface px-3 py-3">
      <div className="flex flex-wrap items-center gap-3">
        {field(from, setFrom, t("Từ trang"), "1")}
        {field(to, setTo, t("đến trang"), book.totalPages ? String(book.totalPages) : "")}
        <button type="submit" className="gg-btn-primary ml-auto px-4 py-2 text-sm" disabled={busy}>
          <BattleGear className="h-4 w-4" />
          {t("Trang bị")}
        </button>
      </div>
      <p className="mt-2 text-xs text-gg-muted">
        {t("Số trang tính theo tệp PDF (bìa trước là trang 1). Để trống cả hai ô là học cả cuốn.")}
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-xs font-bold text-gg-danger-text">
          {error}
        </p>
      ) : null}
      {stages.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {stages.map((stage) => (
            <li key={stage.id} className="inline-flex items-center gap-1.5 border border-gg-accent/50 py-1 pr-1 pl-2 text-xs font-bold">
              {rangeText(stage, book)}
              <button
                type="button"
                className="p-0.5 hover:text-gg-danger-text"
                aria-label={t("Tháo khỏi hành trang")}
                disabled={busy}
                onClick={() => onUnequip(stage)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

/** Chọn một sách điện tử trong Thư viện Hogwarts và phạm vi trang cần học. */
function BookTab({ items, onEquip, onUnequip, busy }) {
  const [openId, setOpenId] = useState(null);
  const [query, setQuery] = useState("");
  const { materials, loading } = useMaterials(listTextbooks);
  const needle = query.trim().toLocaleLowerCase("vi");
  const books = materials.filter((book) => book.title.toLocaleLowerCase("vi").includes(needle));

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("Tìm sách điện tử")}
        aria-label={t("Tìm sách điện tử")}
        className="mb-3 w-full border border-gg-border bg-gg-input px-3 py-2 text-sm text-gg-text outline-none focus:border-gg-accent"
      />
      <MaterialList loading={loading} empty={!books.length} emptyText={t("Chưa có sách điện tử nào.")}>
        {books.map((book) => {
          const stages = items.filter((item) => item.itemType === "TEXTBOOK" && item.refId === book.id);
          const open = openId === book.id;
          return (
            <li key={book.id}>
              <ul>
                <MaterialRow
                  icon={BookOpen}
                  title={book.title}
                  subtitle={[book.subject && t(book.subject), book.grade && gradeLabel(book.grade), book.totalPages ? t("{count} trang", { count: book.totalPages }) : ""]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {stages.length ? (
                    <span className="shrink-0 text-xs font-bold text-gg-accent-text">
                      {t("Đã trang bị {count}", { count: stages.length })}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className="gg-btn px-3 py-1.5 text-xs"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : book.id)}
                  >
                    {t("Chọn")}
                  </button>
                </MaterialRow>
              </ul>
              {open ? <RangeForm book={book} stages={stages} onEquip={onEquip} onUnequip={onUnequip} busy={busy} /> : null}
            </li>
          );
        })}
      </MaterialList>
    </>
  );
}

export default BookTab;
