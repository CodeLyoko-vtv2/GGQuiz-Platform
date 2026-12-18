import { useEffect, useMemo, useRef, useState } from "react";
import {
  TARGET_DEFINITIONS,
  assignByName,
  assignInOrder,
  groupOf,
  moveImage,
  placeImage,
  prunePlacement,
} from "../domain/importImages";
import { sortImageFiles } from "../utils/importImageFiles";

/**
 * Ảnh đang chờ nhập cùng cách ghép vào bảng xem trước.
 * Chưa chỉnh tay thì ghép lại tự động mỗi khi chữ, quy tắc hay cột đích đổi; đã chỉnh tay thì giữ
 * nguyên cho tới khi đổi quy tắc / cột đích hoặc bấm "Ghép lại".
 */
export default function useImportImages(rows, columns) {
  const [images, setImages] = useState([]); // { id, name, file, url }
  const [rule, setRule] = useState("order"); // "order" | "name"
  const [target, setTarget] = useState(TARGET_DEFINITIONS);
  const [manual, setManual] = useState(null);
  const counterRef = useRef(0);
  const imagesRef = useRef(images);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)), []);

  const arrange = (list, taken) =>
    rule === "name"
      ? assignByName(list, rows, columns, taken)
      : assignInOrder(list, rows.length, columns, target, taken);

  const automatic = useMemo(
    () => (rule === "name" ? assignByName(images, rows, columns) : assignInOrder(images, rows.length, columns, target)),
    [images, rows, columns, rule, target]
  );
  const placement = useMemo(
    () => prunePlacement(manual ?? automatic, images, rows.length, columns),
    [manual, automatic, images, rows.length, columns]
  );

  const create = (file) => {
    counterRef.current += 1;
    return { id: `img-${counterRef.current}`, name: file.name, file, url: URL.createObjectURL(file) };
  };

  // Đặt tay theo thứ tự thì lấp cả nhóm ô của cột đích; khớp theo tên thì chỉ đúng ô đó
  const placeInto = (id, cell) =>
    placeImage(placement, id, cell, rule === "order" ? groupOf(cell, target, columns) : []);

  /** Trả về các tệp bị loại để giao diện báo lý do. */
  const addFiles = (files) => {
    const { accepted, wrongType, tooLarge } = sortImageFiles(files);
    if (accepted.length) {
      const added = accepted.map(create);
      setImages([...images, ...added]);
      // Đã chỉnh tay (kể cả tháo xuống) thì chỉ xếp ảnh mới, ảnh đang chờ vẫn nằm chờ
      if (manual) setManual(arrange(added, placement));
    }
    return { wrongType, tooLarge };
  };

  /** Tải riêng một ảnh vào đúng ô `key`. */
  const addToCell = (key, file) => {
    const { accepted, wrongType, tooLarge } = sortImageFiles([file]);
    if (accepted.length) {
      const image = create(accepted[0]);
      setImages([...images, image]);
      setManual(placeInto(image.id, key));
    }
    return { wrongType, tooLarge };
  };

  // Xóa hẳn ảnh; các ô khác giữ nguyên chứ không dồn lên
  const remove = (id) => {
    const image = images.find((item) => item.id === id);
    if (!image) return;
    URL.revokeObjectURL(image.url);
    setImages(images.filter((item) => item.id !== id));
    setManual(Object.fromEntries(Object.entries(placement).filter(([, value]) => value !== id)));
  };

  /** Tháo ảnh khỏi một ô; ảnh vẫn được giữ, hết ô dùng thì hiện lại ở khay. */
  const detach = (cell) => {
    const rest = { ...placement };
    delete rest[cell];
    setManual(rest);
  };

  const clear = () => {
    images.forEach((image) => URL.revokeObjectURL(image.url));
    setImages([]);
    setManual(null);
  };

  return {
    images,
    placement,
    rule,
    target,
    adjusted: manual !== null,
    setRule: (next) => {
      setRule(next);
      setManual(null);
    },
    setTarget: (next) => {
      setTarget(next);
      setManual(null);
    },
    rearrange: () => setManual(null),
    detachAll: () => setManual({}),
    detach,
    addFiles,
    addToCell,
    remove,
    /** `from` là ô đang giữ ảnh, rỗng nếu ảnh lấy từ khay. */
    move: (id, from, to) => setManual(from ? moveImage(placement, from, to) : placeInto(id, to)),
    clear,
  };
}
