import { Plus } from "../icons";

/**
 * Biểu tượng của nút tạo mới (mục "Chế tạo nhanh", nút đầu trang) và nút "Trang bị" trong hành trang:
 * hình của việc đó kèm dấu cộng nhỏ ở góc. Rê chuột vào nút thì dấu cộng xoay một vòng; `spin` đổi giá trị thì xoay lại.
 */
function CreateGlyph({ icon: Icon, spin = 0 }) {
  return (
    <span className="relative shrink-0">
      <Icon className="h-5 w-5" />
      {/* Lớp ngoài xoay khi rê chuột, biểu tượng bên trong xoay khi bấm: hai hiệu ứng không giẫm nhau */}
      <span className="gg-create-plus absolute -top-1.5 -right-2 h-3 w-3">
        <Plus key={spin} className={`block h-3 w-3 ${spin ? "gg-spin-once" : ""}`} strokeWidth={3} />
      </span>
    </span>
  );
}

export default CreateGlyph;
