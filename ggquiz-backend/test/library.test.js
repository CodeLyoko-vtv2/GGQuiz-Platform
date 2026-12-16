const test = require("node:test");
const assert = require("node:assert/strict");
const grades = require("../domain/bookGrades");
const folderItem = require("../domain/folderItem");
const folderList = require("../domain/folderList");

test("khối lớp: danh sách cố định chỉ còn Lớp 1 đến Lớp 12 và Đại học", () => {
  assert.equal(grades.PRESET_GRADES.length, 13);
  assert.deepEqual(grades.PRESET_GRADES.slice(11), ["Lớp 12", "Đại học"]);
  for (const gone of ["IELTS", "TOEIC", "VSTEP", "TOEFL iBT", "Cambridge English", "TOPIK", "HSK", "JLPT", "Khác"]) {
    assert.ok(!grades.PRESET_GRADES.includes(gone), gone);
  }
});

test("khối lớp: nhận mục có sẵn và tên tự nhập nguyên văn, chuẩn hóa chữ hoa / khoảng trắng", () => {
  assert.equal(grades.readGrade("Lớp 9"), "Lớp 9");
  assert.equal(grades.readGrade("  đại   HỌC "), "Đại học");
  assert.equal(grades.readGrade("  Thạc   sĩ "), "Thạc sĩ");
  // Chứng chỉ cũ nay chỉ là một tên tự nhập như mọi tên khác
  assert.equal(grades.readGrade("IELTS"), "IELTS");
  assert.equal(grades.isPresetGrade("ielts"), false);
  assert.equal(grades.isPresetGrade("lớp 3"), true);
});

test("khối lớp: từ chối rỗng, chữ \"Khác\" và tên quá dài", () => {
  assert.throws(() => grades.readGrade(""), /chọn khối lớp/);
  assert.throws(() => grades.readGrade("   "), /chọn khối lớp/);
  assert.throws(() => grades.readGrade(undefined), /chọn khối lớp/);
  assert.throws(() => grades.readGrade(" khác "), /tên khối lớp cụ thể/);
  assert.throws(() => grades.readGrade("x".repeat(grades.MAX_CUSTOM_LENGTH + 1)), /tối đa/);
  assert.equal(grades.readGrade("x".repeat(grades.MAX_CUSTOM_LENGTH)).length, grades.MAX_CUSTOM_LENGTH);
});

test("chặng: Kệ sách là một loại chặng, mỗi kệ một chặng", () => {
  assert.equal(folderItem.CONTENT_SOURCE.BOOKSHELF, "bookshelf");
  const stage = folderItem.readStage({ itemType: "bookshelf", refId: "7" });
  assert.deepEqual(stage, { itemType: "BOOKSHELF", refId: 7, gameId: "" });
  assert.equal(folderItem.variantOf({ ...stage, pageFrom: null, pageTo: null }), "");
  // Các loại chặng có sẵn không đổi
  assert.equal(folderItem.variantOf({ itemType: "TEXTBOOK", pageFrom: 3, pageTo: 9 }), "3-9");
  assert.equal(folderItem.variantOf({ itemType: "SET_GAME", gameId: "wind-blade" }), "wind-blade");
  assert.throws(() => folderItem.readStage({ itemType: "LESSON_PLAN", refId: 1 }), /không hợp lệ/);
});

test("danh sách hành trang: bộ lọc hợp lệ và gộp 'Tất cả'", () => {
  assert.equal(folderList.readFilter(undefined), "all");
  assert.equal(folderList.readFilter("SAVED"), "saved");
  assert.throws(() => folderList.readFilter("hosted"), /Bộ lọc/);

  const at = (day) => new Date(`2026-12-${day}T00:00:00Z`);
  const mine = { id: 1, userId: 5, visibility: "private", updatedAt: at("10") };
  const others = { id: 2, userId: 9, visibility: "public", updatedAt: at("12") };
  const linkOnly = { id: 3, userId: 9, visibility: "unlisted", updatedAt: at("11") };
  const gone = { id: 4, userId: 9, visibility: "private", updatedAt: at("13") };
  const merged = folderList.mergeFolders([mine, others], [others, linkOnly, gone], (folder) => folder.visibility !== "private");
  assert.deepEqual(merged.map((folder) => folder.id), [2, 3, 1]);
});
