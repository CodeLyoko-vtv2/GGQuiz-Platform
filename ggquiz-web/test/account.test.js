import { test } from "node:test";
import assert from "node:assert/strict";
import { DELETE_CONFIRM_WORD, deleteConfirmMatches } from "../src/domain/accountDeletion.js";
import { PASSWORD_MIN, passwordStrength } from "../src/domain/passwordStrength.js";

test("Từ khóa xóa tài khoản: bỏ qua hoa thường, dấu và khoảng trắng thừa", () => {
  assert.equal(deleteConfirmMatches(DELETE_CONFIRM_WORD), true);
  assert.equal(deleteConfirmMatches("  xóa   tài khoản "), true);
  assert.equal(deleteConfirmMatches("XOA TAI KHOAN"), true);
  assert.equal(deleteConfirmMatches("XÓA"), false);
  assert.equal(deleteConfirmMatches(""), false);
});

test("Độ mạnh mật khẩu", () => {
  assert.equal(passwordStrength(""), null);
  assert.equal(passwordStrength("a".repeat(PASSWORD_MIN - 1)).id, "weak");
  assert.equal(passwordStrength("aaaaaaaaaaaa").id, "weak", "lặp một ký tự");
  assert.equal(passwordStrength("12345678").id, "weak", "chuỗi số dễ đoán");
  assert.equal(passwordStrength("hoctapvui").id, "weak");
  assert.equal(passwordStrength("HocTap2026").id, "good");
  assert.equal(passwordStrength("HocTap-2026!vui").id, "strong");
});
