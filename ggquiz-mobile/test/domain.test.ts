import { test } from "node:test";
import assert from "node:assert/strict";
import { isTokenValid, decodeJwtPayload } from "../src/domain/jwt.ts";
import { apiErrorKind, retryAfterMs, serverMessage } from "../src/domain/apiErrorKind.ts";
import { codeError, dateOfBirthError, emailError, formatDateInput, isUnder18, normalizeUsername, passwordError, usernameError } from "../src/domain/authForm.ts";
import { accuracyOf, buildQuizQuestions, practiceDefinition } from "../src/domain/quiz.ts";
import { answersPayload, isChoiceQuestion, isUnsupportedOnMobile, unansweredIds } from "../src/domain/examTaking.ts";
import { rankProgress } from "../src/domain/rankProgress.ts";
import { speechLocaleOf } from "../src/domain/speechLang.ts";

const b64 = (obj: object) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const token = (payload: object) => `${b64({ alg: "HS256" })}.${b64(payload)}.sig`;

test("jwt: token còn hạn / hết hạn / hỏng", () => {
  const now = Date.UTC(2026, 0, 1);
  assert.equal(isTokenValid(token({ userId: 1, exp: now / 1000 + 60 }), now), true);
  assert.equal(isTokenValid(token({ userId: 1, exp: now / 1000 - 1 }), now), false);
  assert.equal(isTokenValid(token({ userId: 1 }), now), true, "không có exp thì coi là còn hạn như web");
  assert.equal(isTokenValid("rác", now), false);
  assert.equal(isTokenValid(null, now), false);
  assert.equal(decodeJwtPayload(token({ userId: 7 }))?.userId, 7);
});

test("lỗi API: phân loại và đọc thời gian chờ của 429", () => {
  assert.equal(apiErrorKind({ code: "ERR_NETWORK" }), "offline");
  assert.equal(apiErrorKind({ code: "ECONNABORTED" }), "timeout");
  assert.equal(apiErrorKind({ response: { status: 429 } }), "rateLimited");
  assert.equal(apiErrorKind({ response: { status: 413 } }), "tooLarge");
  assert.equal(apiErrorKind({ response: { status: 502 } }), "server");
  assert.equal(apiErrorKind({ response: { status: 401 } }), "unauthorized");
  assert.equal(retryAfterMs({ response: { status: 429, data: { retryAfterMs: 90000 } } }), 90000);
  assert.equal(retryAfterMs({ response: { status: 429, headers: { "retry-after": "30" } } }), 30000);
  assert.equal(retryAfterMs({ response: { status: 429 } }), 0);
  assert.equal(serverMessage({ response: { data: { errors: ["a", "b"] } } }), "a, b");
  assert.equal(serverMessage({ response: { data: { message: "x" } } }), "x");
});

test("biểu mẫu: email, mật khẩu, tên người dùng khớp luật backend", () => {
  assert.equal(emailError(""), "emailRequired");
  assert.equal(emailError("a@b"), "emailInvalid");
  assert.equal(emailError("a..b@gmail.com"), "emailInvalid");
  assert.equal(emailError(" ten@gmail.com "), "");
  assert.equal(passwordError("12345"), "passwordShort");
  assert.equal(passwordError("123456"), "");
  assert.equal(passwordError("é".repeat(40)), "passwordLong", "72 BYTE chứ không phải 72 ký tự");
  assert.equal(normalizeUsername("  @Huy.Nguyen "), "huy.nguyen");
  assert.equal(usernameError("ab"), "usernameLength");
  assert.equal(usernameError("_abc"), "usernameChars");
  assert.equal(usernameError("a..b"), "usernameDots");
  assert.equal(usernameError("huy_2005"), "");
  assert.equal(codeError("12345"), "codeInvalid");
  assert.equal(codeError(" 123456 "), "");
});

test("ngày sinh: định dạng, ngày có thật, không ở tương lai", () => {
  const now = new Date(Date.UTC(2026, 5, 1));
  assert.equal(formatDateInput("20050821"), "2005-08-21");
  assert.equal(formatDateInput("2005-8"), "2005-8");
  assert.equal(formatDateInput("2005082199"), "2005-08-21");
  assert.equal(dateOfBirthError("2005-08-21", now), "");
  assert.equal(dateOfBirthError("2005-02-30", now), "dobInvalid");
  assert.equal(dateOfBirthError("1899-01-01", now), "dobInvalid");
  assert.equal(dateOfBirthError("2030-01-01", now), "dobFuture");
  assert.equal(dateOfBirthError("", now), "dobRequired");
  assert.equal(isUnder18("2010-01-01", now), true);
  assert.equal(isUnder18("2000-01-01", now), false);
});

const cards = [
  { id: 1, term: "cat", definitions: ["mèo"] },
  { id: 2, term: "dog", definitions: ["chó"] },
  { id: 3, term: "bird", definition: "chim" },
  { id: 4, term: "fish", definitions: ["cá"] },
  { id: 5, term: "empty", definitions: [""] },
];

test("trắc nghiệm: mỗi thẻ có đủ dữ liệu một câu, đáp án đúng nằm trong 4 lựa chọn không trùng", () => {
  const questions = buildQuizQuestions(cards, 0, () => 0.3);
  assert.equal(questions.length, 4, "thẻ không có định nghĩa bị bỏ");
  for (const q of questions) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correctAnswer));
  }
  assert.deepEqual(buildQuizQuestions([], 0), []);
  assert.equal(practiceDefinition({ id: 9, term: "x", definitions: ["a", "b"] }, "all"), "a\nb");
  assert.equal(practiceDefinition({ id: 9, term: "x", definitions: ["a", "b"] }, 1), "b");
  assert.equal(accuracyOf(3, 4), 75);
  assert.equal(accuracyOf(0, 0), 0);
});

test("làm bài thi: đếm câu chưa trả lời, bỏ câu Nói, chỉ gửi câu có đáp án", () => {
  const qs = [
    { id: 1, type: "mcq", options: [{ key: "A", text: "x" }] },
    { id: 2, type: "writing" },
    { id: 3, type: "speaking" },
    { id: 4, type: "word_form" },
  ];
  assert.equal(isChoiceQuestion(qs[0]), true);
  assert.equal(isChoiceQuestion(qs[1]), false);
  assert.equal(isUnsupportedOnMobile(qs[2]), true);
  assert.deepEqual(unansweredIds(qs, { "1": "A", "2": "  ", "4": "<p>&nbsp;</p>" }), [2, 4]);
  assert.deepEqual(answersPayload(qs, { "1": "A", "2": "", "3": "data:audio/x", "4": "went" }), { "1": "A", "4": "went" });
});

test("hạng: tiến độ lên hạng dùng bảng của shared/rules/ranks.js", () => {
  const start = rankProgress(0);
  assert.equal(start.current.id, "IRON");
  assert.equal(start.next?.id, "BRONZE");
  assert.equal(start.ratio, 0);
  assert.equal(start.remaining, 300);
  assert.equal(rankProgress(150).ratio, 0.5);
  const top = rankProgress(999999);
  assert.equal(top.current.id, "CHALLENGER");
  assert.equal(top.next, null);
  assert.equal(top.ratio, 1);
  assert.equal(rankProgress(-5).current.id, "IRON");
});

test("giọng đọc: ánh xạ mã ngôn ngữ sang BCP 47", () => {
  assert.equal(speechLocaleOf("en"), "en-US");
  assert.equal(speechLocaleOf("vi"), "vi-VN");
  assert.equal(speechLocaleOf("auto"), undefined);
  assert.equal(speechLocaleOf(""), undefined);
  assert.equal(speechLocaleOf("pt-BR"), "pt-PT");
});
