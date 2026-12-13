import { PageFlip } from "page-flip/dist/js/page-flip.module.js";

/**
 * page-flip 2.0.7 với ba chỗ vá cho trình đọc sách (bản được ghim đúng số hiệu trong package.json):
 * - dừng được vòng requestAnimationFrame khi hủy, bản gốc vẽ mãi;
 * - lật lùi được ở chế độ một trang khi chỉ cho bấm vào góc;
 * - lật có hoạt ảnh một lượt đến trang bất kỳ.
 */
export default class BookFlip extends PageFlip {
  constructor(root, settings) {
    super(root, settings);
    this.disposed = false;

    // Thư viện tạo bộ vẽ trong loadFromHTML rồi gọi start() ngay: thay start() lúc nó được gán
    let renderer = null;
    Object.defineProperty(this, "render", {
      get: () => renderer,
      set: (next) => {
        renderer = next;
        next.start = () => {
          next.update();
          const loop = (time) => {
            if (this.disposed) return;
            next.render(time);
            requestAnimationFrame(loop);
          };
          requestAnimationFrame(loop);
        };
      },
    });
  }

  // Bản gốc chạm vào x = 10 tính từ khung, ở chế độ một trang điểm đó không phải là góc sách
  flipPrev(corner = "top") {
    const rect = this.getRender().getRect();
    const y = corner === "bottom" ? rect.top + rect.height - 2 : rect.top + 1;
    this.getFlipController().flip({ x: rect.left + 10, y });
  }

  /**
   * Cuốn sách mở đôi đang đóng ở bìa "front" / "back", hay đang mở ("").
   * `step` = 1 hoặc -1 để biết trước kết quả của cú lật tới hoặc lui.
   */
  closedSide(step = 0) {
    const pages = this.getPageCollection();
    const index = pages.getCurrentSpreadIndex() + step;
    if (index <= 0) return "front";
    return index >= pages.getSpread().length - 1 ? "back" : "";
  }

  /** Hướng của cú lật đang diễn ra: 1 là lật tới, -1 là lật lui. */
  flipStep() {
    // FlipDirection của thư viện: 0 là tới, 1 là lui
    return this.getFlipController().getCalculation()?.getDirection() === 1 ? -1 : 1;
  }

  /** Cho hoạt ảnh đang chạy xong ngay. */
  settle() {
    this.getRender().finishAnimation();
  }

  /** Lật một lượt đến trang `index` (đếm từ 0), cách bao xa cũng được. */
  goTo(index) {
    const pages = this.getPageCollection();
    const from = pages.getCurrentSpreadIndex();
    const to = pages.getSpreadIndexByPage(index);
    if (to === null || to === from) return;
    // Giả như đang đứng ngay kề trang đích rồi lật một trang
    pages.setCurrentSpreadIndex(to > from ? to - 1 : to + 1);
    if (to > from) this.flipNext();
    else this.flipPrev();
  }

  dispose() {
    this.disposed = true;
    this.destroy();
  }
}
