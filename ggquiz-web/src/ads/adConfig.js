// Cấu hình quảng cáo tập trung: đổi ở đây là đổi cho mọi vị trí.
export const AD_CONFIG = {
  /** Số giây phải xem trước khi nút "Bỏ qua quảng cáo" bấm được. */
  skipAfterSeconds: 5,
  /** Hai quảng cáo liên tiếp cách nhau ít nhất chừng này (ms). */
  minGapMs: 90_000,
  /** Bộ thẻ ít hơn số thẻ này thì không chèn quảng cáo giữa chừng. */
  minCards: 4,
};

/**
 * Các vị trí có quảng cáo; nhà cung cấp dùng mã này để chọn đơn vị quảng cáo. Khớp AD_PLACEMENTS của backend
 * (services/economyService.js). "Tổ chức thi" cố ý không có quảng cáo: người tổ chức đang đợi cả phòng.
 */
export const AD_PLACEMENTS = {
  flashcardHalf: "flashcard-half",
  examPractice: "exam-practice",
  bookOpen: "book-open",
  backpackHalf: "backpack-half",
};
