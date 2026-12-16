import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowPaste,
  blockedShortcut,
  isForeignElement,
  lockReasonOf,
  pageSqueezed,
  sidebarSuspected,
  viewportRatio,
} from "../src/domain/proctorGuard.js";
import { isRoomPath, readAwayRecord, REMIND_MS, shouldRemind } from "../src/domain/proctorAway.js";
import {
  canSubmitDraft,
  draftCount,
  draftNumbers,
  draftPayload,
  emptyDraft,
  readDraft,
  removeDraftItem,
  setDraftItem,
  setDraftOverall,
} from "../src/domain/appealDraft.js";

test("phím tắt: chặn sao chép / xem nguồn / in / lưu / công cụ nhà phát triển", () => {
  assert.equal(blockedShortcut({ key: "c", ctrlKey: true }), "copy");
  assert.equal(blockedShortcut({ key: "A", metaKey: true }), "copy");
  assert.equal(blockedShortcut({ key: "u", ctrlKey: true }), "source");
  assert.equal(blockedShortcut({ key: "p", ctrlKey: true }), "print");
  assert.equal(blockedShortcut({ key: "s", metaKey: true }), "save");
  assert.equal(blockedShortcut({ key: "F12" }), "devtools");
  assert.equal(blockedShortcut({ key: "I", ctrlKey: true, shiftKey: true }), "devtools");
  assert.equal(blockedShortcut({ key: "j", metaKey: true, altKey: true }), "devtools");
  assert.equal(blockedShortcut({ key: "c" }), null, "gõ chữ c bình thường");
  assert.equal(blockedShortcut({ key: "z", ctrlKey: true }), null, "hoàn tác vẫn dùng được");
});

test("phím tắt trong ô trả lời: được chọn hết / chép chữ của mình, vẫn không in hay xem nguồn", () => {
  const editable = { editable: true };
  assert.equal(blockedShortcut({ key: "a", ctrlKey: true }, editable), null);
  assert.equal(blockedShortcut({ key: "c", ctrlKey: true }, editable), null);
  assert.equal(blockedShortcut({ key: "p", ctrlKey: true }, editable), "print");
  assert.equal(blockedShortcut({ key: "u", ctrlKey: true }, editable), "source");
});

test("dán: chỉ nhận chữ chép từ chính ô trả lời", () => {
  assert.equal(allowPaste("đoạn tôi vừa viết", ["đoạn tôi vừa viết"]), true);
  assert.equal(allowPaste("Đáp án của AI", ["đoạn tôi vừa viết"]), false);
  assert.equal(allowPaste("   ", []), true);
});

test("thanh bên: tỉ lệ vật lý không đổi khi phóng to trang, hụt hơn 12% là nghi vấn", () => {
  const base = viewportRatio({ innerWidth: 1920, outerWidth: 1920, devicePixelRatio: 1 });
  // Phóng to 125%: bề ngang CSS hẹp lại nhưng devicePixelRatio tăng theo
  const zoomed = viewportRatio({ innerWidth: 1536, outerWidth: 1920, devicePixelRatio: 1.25 });
  assert.equal(base, zoomed);
  assert.equal(sidebarSuspected(zoomed, base), false);
  // Mở thanh bên 400px
  const narrowed = viewportRatio({ innerWidth: 1520, outerWidth: 1920, devicePixelRatio: 1 });
  assert.equal(sidebarSuspected(narrowed, base), true);
  // Cửa sổ có viền: hụt vài điểm ảnh không tính
  assert.equal(sidebarSuspected(viewportRatio({ innerWidth: 1904, outerWidth: 1920 }), base), false);
  assert.equal(sidebarSuspected(narrowed, 0), false, "chưa có mốc thì chưa xét");
  assert.equal(viewportRatio({ innerWidth: 0, outerWidth: 0 }), null);
});

test("trang bị tiện ích đẩy hẹp", () => {
  assert.equal(pageSqueezed({ bodyWidth: 1100, viewportWidth: 1500 }), true);
  assert.equal(pageSqueezed({ bodyWidth: 1485, viewportWidth: 1500 }), false);
});

test("phần tử lạ: tiện ích chèn vào thì vô hiệu hóa, phần tử của GGQuiz thì không", () => {
  assert.equal(isForeignElement({ tagName: "sider-quick-search-error-boundary" }), true);
  assert.equal(isForeignElement({ tagName: "DIV", id: "monica-content-root" }), true);
  assert.equal(isForeignElement({ tagName: "DIV", id: "root" }), false);
  assert.equal(isForeignElement({ tagName: "DIV", ownKeys: ["__reactFiber$x1", "__reactProps$x1"] }), false, "cổng của React");
  assert.equal(isForeignElement({ tagName: "A", own: true }), false, "phần tử tự gắn data-gg-own");
  assert.equal(isForeignElement({ tagName: "SCRIPT" }), false);
  assert.equal(isForeignElement({ tagName: "vite-error-overlay" }), false);
});

test("lý do khóa ưu tiên", () => {
  assert.equal(lockReasonOf({}), null);
  assert.equal(lockReasonOf({ unfocused: true, sidebar: true }), "sidebar");
  assert.equal(lockReasonOf({ squeezed: true }), "sidebar");
  assert.equal(lockReasonOf({ translated: true, sidebar: true }), "translate");
  assert.equal(lockReasonOf({ framed: true, translated: true }), "framed");
  assert.equal(lockReasonOf({ unfocused: true }), "focus");
});

test("nhắc giám thị: đúng trang quản lý phòng và mỗi 5 phút", () => {
  assert.equal(isRoomPath("/live/12", 12), true);
  assert.equal(isRoomPath("/live/12/", "12"), true);
  assert.equal(isRoomPath("/live/12/take", 12), false);
  assert.equal(isRoomPath("/exams/3/grading/12", 12), false);
  assert.equal(shouldRemind({ now: 1_000_000, lastPromptAt: 1_000_000 - REMIND_MS + 1 }), false);
  assert.equal(shouldRemind({ now: 1_000_000, lastPromptAt: 1_000_000 - REMIND_MS }), true);
  assert.equal(shouldRemind({ now: 5, lastPromptAt: 0, interval: 5 }), true);
  assert.equal(readAwayRecord({ sessionId: "x" }), null);
  assert.deepEqual(readAwayRecord({ sessionId: "7", examTitle: "Đề", lastPromptAt: 9 }), {
    sessionId: 7,
    userId: null,
    examTitle: "Đề",
    code: "",
    since: 0,
    lastPromptAt: 9,
  });
});

test("đơn phúc khảo nháp: thêm, sửa, gỡ và gửi theo thứ tự đề", () => {
  const order = [31, 32, 33];
  let draft = emptyDraft();
  assert.equal(canSubmitDraft(draft, order), false);
  draft = setDraftItem(draft, 33, "Thiếu ý");
  draft = setDraftItem(draft, 31, "Đáp án C cũng đúng");
  draft = setDraftItem(draft, 31, "Đáp án C đúng theo sách");
  assert.equal(draftCount(draft, order), 2);
  assert.deepEqual(draftNumbers(draft, order), [1, 3]);
  draft = setDraftOverall(draft, "  ");
  assert.deepEqual(draftPayload(draft, order), {
    items: [
      { questionId: 31, reason: "Đáp án C đúng theo sách" },
      { questionId: 33, reason: "Thiếu ý" },
    ],
    overall: "",
  });
  draft = removeDraftItem(draft, 33);
  draft = setDraftItem(draft, 31, "   ");
  assert.equal(draftCount(draft), 0, "lý do trống là gỡ khỏi đơn");
  draft = setDraftOverall(draft, "Xem lại cả bài");
  assert.equal(canSubmitDraft(draft, order), true, "chỉ có lý do chung vẫn gửi được");
});

test("đơn phúc khảo nháp: đọc lại từ bộ nhớ, bỏ phần hỏng và câu không còn trong đề", () => {
  const draft = readDraft({ items: { 5: "Lý do", abc: "x", 6: "  " }, overall: 42 });
  assert.deepEqual(draft, { items: { 5: "Lý do" }, overall: "42" });
  assert.equal(draftCount(draft, [7, 8]), 0);
  assert.deepEqual(readDraft(null), emptyDraft());
  assert.equal(readDraft({ items: { 1: "a".repeat(2000) } }).items[1].length, 1000);
});
