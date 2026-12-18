import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ALL_GRADES,
  PRESET_GRADES,
  activeGrade,
  compareGrades,
  gradeChoices,
  gradeRank,
  matchesGrade,
} from "../src/domain/bookGrades.js";
import { needsLogin, stageHref } from "../src/domain/roadmap.js";

test("khối lớp: danh sách cố định chỉ còn Lớp 1 đến Lớp 12 và Đại học", () => {
  assert.equal(PRESET_GRADES.length, 13);
  assert.deepEqual(PRESET_GRADES.slice(0, 2), ["Lớp 1", "Lớp 2"]);
  assert.deepEqual(PRESET_GRADES.slice(11), ["Lớp 12", "Đại học"]);
  for (const gone of ["IELTS", "TOEIC", "JLPT", "Khác"]) assert.ok(!PRESET_GRADES.includes(gone), gone);
});

test("khối lớp: mỗi tên tự nhập là một lựa chọn lọc riêng sau Đại học, không trùng, không có Khác", () => {
  const choices = gradeChoices(["Lớp 3", "Thạc sĩ", "  thạc   sĩ ", "Cao đẳng", "", null, "lớp 3", "IELTS"]);
  assert.deepEqual(choices, [...PRESET_GRADES, "Cao đẳng", "IELTS", "Thạc sĩ"]);
  assert.ok(!choices.includes("Khác"));
  assert.deepEqual(gradeChoices([]), PRESET_GRADES);

  assert.equal(matchesGrade({ grade: "Thạc sĩ" }, "thạc sĩ"), true);
  assert.equal(matchesGrade({ grade: "Thạc sĩ" }, "Cao đẳng"), false);
  assert.equal(matchesGrade({ grade: "Lớp 7" }, ALL_GRADES), true);
  assert.equal(matchesGrade({ grade: "Lớp 7" }, "Lớp 8"), false);

  // Lựa chọn đã nhớ / trên đường dẫn không còn sách nào thì quay về "Tất cả"
  assert.equal(activeGrade("thạc sĩ", choices), "Thạc sĩ");
  assert.equal(activeGrade("Khác", choices), ALL_GRADES);
  assert.equal(activeGrade(null, choices), ALL_GRADES);
});

test("khối lớp: xếp theo lớp, rồi Đại học, rồi tên tự nhập theo A → Z", () => {
  const order = ["Thạc sĩ", "Lớp 12", "Cao đẳng", "Đại học", "Lớp 2"].sort(compareGrades);
  assert.deepEqual(order, ["Lớp 2", "Lớp 12", "Đại học", "Cao đẳng", "Thạc sĩ"]);
  assert.equal(gradeRank("Ôn thi THPTQG"), PRESET_GRADES.length);
});

test("chặng Kệ sách: mở vào trang kệ, cần đăng nhập, mang theo hành trang và chặng", () => {
  const stage = { id: 31, itemType: "BOOKSHELF", refId: 4, href: "/curriculum/shelves/4" };
  assert.equal(needsLogin(stage), true);
  assert.equal(stageHref(stage, 9), "/curriculum/shelves/4?backpack=9&stage=31");
  // Các loại chặng có sẵn không đổi
  assert.equal(needsLogin({ itemType: "STUDY_SET" }), false);
  assert.equal(needsLogin({ itemType: "EXAM" }), true);
  assert.equal(needsLogin({ itemType: "TEXTBOOK" }), true);
  assert.equal(
    stageHref({ id: 5, itemType: "TEXTBOOK", href: "/curriculum/2/read", pageFrom: 3, pageTo: 8 }, 9),
    "/curriculum/2/read?page=3&backpack=9&stage=5"
  );
});
