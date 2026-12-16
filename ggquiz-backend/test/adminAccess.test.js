const test = require("node:test");
const assert = require("node:assert/strict");
const { describeAdminRequest, describeEvent, ROUTE_ACTIONS } = require("../domain/adminActivity");
const { adminChangeError, sessionLifetime, temporaryPasswordError } = require("../domain/adminAccess");
const { classifyAccount, emailProblem, parseIdList, parseEmailList } = require("../domain/accountAudit");

test("nhật ký quản trị: chỉ ghi thao tác ghi thành công của route đã biết", () => {
  assert.deepEqual(describeAdminRequest({ method: "DELETE", routePath: "/textbooks/:id", params: { id: "7" }, status: 200 }), {
    action: "textbook.delete",
    targetType: "textbook",
    targetId: "7",
    summary: "Xóa sách #7",
  });
  assert.equal(describeAdminRequest({ method: "GET", routePath: "/textbooks/:id", params: { id: "7" }, status: 200 }), null);
  assert.equal(describeAdminRequest({ method: "DELETE", routePath: "/textbooks/:id", params: { id: "7" }, status: 409 }), null);
  assert.equal(describeAdminRequest({ method: "POST", routePath: "/unknown", status: 200 }), null);
  assert.equal(describeAdminRequest({ method: "POST", routePath: "/textbooks", status: 201 }).summary, "Tạo sách");
  assert.equal(describeEvent("login", 3).action, "auth.login");
  assert.throws(() => describeEvent("nope"));
});

test("nhật ký quản trị: mọi route ghi trong adminRoutes đều có tên", () => {
  const fs = require("node:fs");
  const source = fs.readFileSync(require.resolve("../routes/adminRoutes.js"), "utf8");
  const writes = [...source.matchAll(/router\.(post|put|patch|delete)\("([^"]+)"/g)]
    .map(([, method, path]) => `${method.toUpperCase()} ${path}`)
    // Cổng vào ghi bằng sự kiện riêng (đăng nhập, đặt lại mật khẩu) hoặc không cần ghi
    .filter((key) => !["POST /login", "POST /forgot-password", "POST /reset-password", "POST /me/password"].includes(key));
  const missing = writes.filter((key) => !ROUTE_ACTIONS[key]);
  assert.deepEqual(missing, []);
});

test("quyền quản trị: không tự khóa, luôn còn một Quản trị viên hoạt động", () => {
  const admin = { id: 1, role: "ADMIN", status: "active" };
  const other = { id: 2, role: "ADMIN", status: "active" };
  assert.match(adminChangeError({ actorId: 1, target: admin, change: { status: "banned" }, activeAdmins: 2 }), /tự khóa/);
  assert.match(adminChangeError({ actorId: 1, target: admin, change: { role: "STUDENT" }, activeAdmins: 2 }), /tự khóa/);
  assert.equal(adminChangeError({ actorId: 1, target: other, change: { status: "banned" }, activeAdmins: 2 }), "");
  assert.match(adminChangeError({ actorId: 1, target: other, change: { role: "STUDENT" }, activeAdmins: 1 }), /ít nhất một/);
  // Mở khóa thì luôn được
  assert.equal(adminChangeError({ actorId: 1, target: { ...other, status: "banned" }, change: { status: "active" }, activeAdmins: 1 }), "");
  assert.equal(sessionLifetime(true), "7d");
  assert.equal(sessionLifetime(false), "12h");
  assert.match(temporaryPasswordError("short1"), /8 ký tự/);
  assert.match(temporaryPasswordError("onlyletters"), /chữ và số/);
  assert.equal(temporaryPasswordError("Tam12345"), "");
});

test("rà soát tài khoản: email ảo, chưa xác nhận OTP và tài khoản được giữ", () => {
  const now = new Date("2026-12-16T00:00:00Z");
  const old = new Date("2026-12-10T00:00:00Z");
  const base = { id: 9, role: "STUDENT", isVerified: true, verificationToken: null, createdAt: old };
  const keepEmails = parseEmailList("owner@gmail.com, Second@Gmail.com");

  assert.equal(emailProblem("a@example.com"), "reserved_domain");
  assert.equal(emailProblem("a@ggquiz.local"), "reserved_domain");
  assert.equal(emailProblem("a@mailinator.com"), "disposable_domain");
  assert.equal(emailProblem("not-an-email"), "invalid_format");
  assert.equal(emailProblem("ban.that@gmail.com"), "");

  const verdict = (user) => classifyAccount({ ...base, ...user }, { keepEmails, now }).verdict;
  assert.equal(verdict({ email: "real.person@gmail.com" }), "keep");
  assert.equal(verdict({ email: "x@example.com" }), "delete");
  assert.equal(verdict({ email: "x@example.com", role: "ADMIN" }), "keep");
  assert.equal(verdict({ email: "second@gmail.com", isVerified: false, verificationToken: "t" }), "keep");
  assert.equal(verdict({ email: "x@example.com", paidOrders: 1 }), "keep");
  // Đăng ký nhưng không nhập OTP: quá 24 giờ thì đề xuất xóa, còn hạn thì chỉ xem lại
  assert.equal(verdict({ email: "new@gmail.com", isVerified: false, verificationToken: "t" }), "delete");
  assert.equal(verdict({ email: "new@gmail.com", isVerified: false, verificationToken: "t", createdAt: new Date("2026-12-15T12:00:00Z") }), "review");
  // Nghi ngờ nhưng có thể là người thật: không bao giờ tự xóa
  assert.equal(verdict({ email: "test123@gmail.com" }), "review");
  assert.equal(verdict({ email: "old@gmail.com", isVerified: false }), "review");

  assert.deepEqual(parseIdList("3, 4,4,x,-1,5"), [3, 4, 5]);
});
