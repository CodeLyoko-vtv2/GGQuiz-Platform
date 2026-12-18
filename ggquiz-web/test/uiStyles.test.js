import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_THEME_STYLE,
  THEME_STYLES,
  nextThemeStyle,
  normalizeThemeStyle,
  themeStylePosition,
} from "../../shared/uiStyles.js";
import { documentTitle, titleKeyOf } from "../src/domain/routeMeta.js";

test("Nút Phong cách đi vòng qua mọi phong cách rồi quay về phong cách đầu", () => {
  const ids = THEME_STYLES.map((style) => style.id);
  let current = ids[0];
  const visited = [current];
  for (let step = 1; step < ids.length; step += 1) {
    current = nextThemeStyle(current);
    visited.push(current);
  }
  assert.deepEqual(visited, ids);
  assert.equal(nextThemeStyle(current), ids[0]);
  assert.equal(themeStylePosition(ids[0]), 1);
  assert.equal(themeStylePosition(ids.at(-1)), ids.length);
});

test("Phong cách lạ quy về mặc định, và bước kế tiếp tính từ mặc định", () => {
  assert.equal(normalizeThemeStyle("khong-co"), DEFAULT_THEME_STYLE);
  assert.equal(normalizeThemeStyle(undefined), DEFAULT_THEME_STYLE);
  assert.equal(nextThemeStyle("khong-co"), nextThemeStyle(DEFAULT_THEME_STYLE));
  THEME_STYLES.forEach((style) => {
    assert.ok(style.name && style.favicon, `${style.id} cần tên và favicon`);
  });
});

test("Tiêu đề trang theo đường dẫn: mẫu dài thắng mẫu ngắn, / tùy đăng nhập", () => {
  assert.equal(titleKeyOf("/", true), "home");
  assert.equal(titleKeyOf("/", false), "welcome");
  assert.equal(titleKeyOf("/exams/create", true), "createScroll");
  assert.equal(titleKeyOf("/exams/12", true), "scroll");
  assert.equal(titleKeyOf("/curriculum/shelves/3", true), "library");
  assert.equal(titleKeyOf("/legal/privacy", false), "privacy");
  assert.equal(titleKeyOf("/khong-ton-tai", false), "");
  assert.equal(documentTitle("Cửa hàng"), "Cửa hàng · GGQuiz");
  assert.equal(documentTitle("", "GGQuiz", "Khẩu hiệu"), "GGQuiz - Khẩu hiệu");
  assert.equal(documentTitle(""), "GGQuiz");
});
