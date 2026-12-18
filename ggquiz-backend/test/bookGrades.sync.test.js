// Backend, web và admin mỗi nơi giữ một bản danh sách khối lớp (bốn dự án npm độc lập, không có gói dùng chung).
// Kiểm thử này giữ ba bản là một nguồn sự thật: cùng danh sách cố định, cùng cách chuẩn hóa và gộp tên tự nhập.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const backend = require("../domain/bookGrades");

const load = (project) =>
  import(pathToFileURL(path.join(__dirname, "..", "..", project, "src", "domain", "bookGrades.js")).href);

const SAMPLES = ["Lớp 3", "  thạc   SĨ ", "Thạc sĩ", "Cao đẳng", "ĐẠI HỌC", "", null, "Ôn thi THPTQG", "IELTS"];

for (const project of ["ggquiz-web", "ggquiz-admin"]) {
  test(`khối lớp: bản của ${project} khớp backend`, async () => {
    const copy = await load(project);
    assert.deepEqual(copy.PRESET_GRADES, backend.PRESET_GRADES);
    for (const sample of SAMPLES) {
      assert.equal(copy.cleanGrade(sample), backend.cleanGrade(sample), String(sample));
      assert.equal(copy.gradeKey(sample), backend.gradeKey(sample), String(sample));
    }
  });
}

test("khối lớp: web và admin dựng cùng một danh sách lựa chọn lọc", async () => {
  const [web, admin] = await Promise.all([load("ggquiz-web"), load("ggquiz-admin")]);
  assert.deepEqual(web.gradeChoices(SAMPLES), admin.gradeChoices(SAMPLES));
  // Cùng một khối lớp viết khác hoa / thường chỉ hiện một lần, theo cách viết gặp trước
  assert.deepEqual(web.gradeChoices(SAMPLES).slice(backend.PRESET_GRADES.length), ["Cao đẳng", "IELTS", "Ôn thi THPTQG", "thạc SĨ"]);
});
