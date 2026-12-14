// Lưới học liệu dựng từ đúng các thẻ ở trang danh sách của từng loại, dùng cho Đại sảnh huyền thoại
// và trang tìm kiếm. `tagFor(item)` là nhãn gắn ở góc trên thẻ (thứ hạng, số liệu).
import { useNavigate } from "react-router-dom";
import { getStoredUser } from "../../api/client";
import useEditableList from "../../hooks/useEditableList";
import useZoomOpen from "../../hooks/useZoomOpen";
import { playUiSound } from "../../utils/uiSound";
import ResourceActionDropdown from "../common/ResourceActionDropdown";
import BookCatalogCard from "../curriculum/BookCatalogCard";
import DragonScroll from "../exams/scroll/DragonScroll";
import DeckStack from "../flashcards/DeckStack";

function useMenu(type, { patch, remove }) {
  const myId = Number(getStoredUser()?.id) || null;
  return (item) => (onOpenChange) => (
    <ResourceActionDropdown
      type={type}
      resource={item}
      isOwner={Boolean(myId) && item.userId === myId}
      onChange={(change) => patch(item.id, change)}
      onDeleted={() => remove(item.id)}
      onOpenChange={onOpenChange}
    />
  );
}

export function DeckGrid({ sets, tagFor }) {
  const navigate = useNavigate();
  const editable = useEditableList(sets);
  const menu = useMenu("studyset", editable);
  const { opening, open: zoomOpen } = useZoomOpen({ duration: 440, maxScale: 1.9 });

  const open = (set, element) => {
    if (opening) return;
    playUiSound("dive");
    zoomOpen(set.id, element, () => navigate(`/set/${set.id}`, { state: { fromZoom: true } }));
  };

  return (
    <ul className="grid grid-cols-1 gap-x-7 gap-y-8 px-1 pt-3 sm:grid-cols-2 lg:grid-cols-3">
      {editable.list.map((set, index) => (
        <DeckStack
          key={set.id}
          set={set}
          index={index}
          opening={opening}
          onOpen={open}
          renderMenu={menu(set)}
          tag={tagFor?.(set)}
        />
      ))}
    </ul>
  );
}

export function ScrollGrid({ exams, tagFor }) {
  const navigate = useNavigate();
  const editable = useEditableList(exams);
  const menu = useMenu("exam", editable);
  const { opening, open: zoomOpen } = useZoomOpen({ duration: 440, maxScale: 1.9 });

  const open = (exam, element, path) => {
    if (opening) return;
    playUiSound("dive");
    zoomOpen(exam.id, element, () => navigate(path, { state: { fromZoom: true } }));
  };

  return (
    // Chừa chỗ bên dưới cho cuộn của hàng cuối mở ra
    <ul className="grid grid-cols-1 gap-x-8 gap-y-6 pt-3 pb-44 md:grid-cols-2 lg:grid-cols-3">
      {editable.list.map((exam, index) => (
        <DragonScroll
          key={exam.id}
          exam={exam}
          index={index}
          resultsOnly={exam.canView === false}
          opening={opening}
          onOpen={open}
          renderMenu={menu(exam)}
          tag={tagFor?.(exam)}
        />
      ))}
    </ul>
  );
}

/** `menuFor(book)`: menu "..." đặt ở góc trên bìa, ngoài liên kết của thẻ. */
export function BookGrid({ books, tagFor, menuFor }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 pt-3 sm:grid-cols-3 lg:grid-cols-5">
      {books.map((book) => (
        <li key={book.id} className="relative">
          {tagFor?.(book)}
          <BookCatalogCard book={book} />
          {menuFor ? <div className="absolute top-2 right-2 z-10 bg-gg-panel">{menuFor(book)}</div> : null}
        </li>
      ))}
    </ul>
  );
}
