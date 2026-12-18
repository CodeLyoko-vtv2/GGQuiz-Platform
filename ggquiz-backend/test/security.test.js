// Giới hạn tần suất, CORS và giới hạn kích thước thân JSON: luật thuần + một máy chủ Express thật chạy cục bộ.
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cors = require("cors");
const { createLimiter, readRateLimitConfig, waitText } = require("../domain/rateLimit");
const { allowedOrigins, isOriginAllowed } = require("../domain/cors");
const { bodyLimitFor, DEFAULT_LIMIT, LARGE_LIMIT, ADMIN_LIMIT } = require("../domain/bodyLimits");
const { rateLimit } = require("../middleware/rateLimit");
const { jsonBody, bodyErrorHandler } = require("../middleware/jsonBody");

test("bộ đếm tần suất: khóa khi đủ lượt, tự mở sau cửa sổ, các khóa độc lập", () => {
  let time = 0;
  const limiter = createLimiter({ windowMs: 1000, max: 3, now: () => time });
  for (let i = 0; i < 3; i += 1) {
    assert.equal(limiter.check("a").allowed, true);
    limiter.hit("a");
  }
  const blocked = limiter.check("a");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterMs, 1000);
  assert.equal(limiter.check("b").allowed, true);
  time = 1001;
  assert.equal(limiter.check("a").allowed, true);
  limiter.hit("a");
  limiter.prune();
  assert.equal(limiter.size, 1);
});

test("cấu hình tần suất: mặc định rộng, đọc biến môi trường, bỏ qua giá trị sai, tắt được", () => {
  const defaults = readRateLimitConfig({});
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.windowMs, 15 * 60 * 1000);
  assert.ok(defaults.failedAttempts >= 20, "ngưỡng đăng nhập sai phải đủ rộng để không tự khóa khi demo");
  const custom = readRateLimitConfig({ RATE_LIMIT_WINDOW_MINUTES: "5", RATE_LIMIT_FAILED_ATTEMPTS: "7", RATE_LIMIT_MAIL_REQUESTS: "abc" });
  assert.equal(custom.windowMs, 5 * 60 * 1000);
  assert.equal(custom.failedAttempts, 7);
  assert.equal(custom.mailRequests, defaults.mailRequests);
  assert.equal(readRateLimitConfig({ RATE_LIMIT: "OFF" }).enabled, false);
  assert.equal(waitText(1), "1 phút");
  assert.equal(waitText(61000), "2 phút");
});

test("CORS: origin cấu hình, localhost khi phát triển, không Origin luôn qua, production siết chặt", () => {
  const env = { FRONTEND_URL: "https://ggquiz.example/", ADMIN_URL: "https://admin.ggquiz.example", CORS_ORIGINS: "https://m.ggquiz.example, https://x.example/" };
  assert.deepEqual(allowedOrigins(env), ["https://ggquiz.example", "https://admin.ggquiz.example", "https://m.ggquiz.example", "https://x.example"]);
  assert.deepEqual(allowedOrigins({}), ["http://localhost:5173", "http://localhost:5174"]);

  const production = { ...env, NODE_ENV: "production" };
  assert.equal(isOriginAllowed(undefined, production), true);
  assert.equal(isOriginAllowed("https://ggquiz.example", production), true);
  assert.equal(isOriginAllowed("https://m.ggquiz.example", production), true);
  assert.equal(isOriginAllowed("https://evil.example", production), false);
  assert.equal(isOriginAllowed("http://localhost:3000", production), false);

  assert.equal(isOriginAllowed("http://localhost:8081", {}), true);
  assert.equal(isOriginAllowed("http://127.0.0.1:5173", {}), true);
  assert.equal(isOriginAllowed("http://192.168.1.20:5173", {}), true);
  assert.equal(isOriginAllowed("http://172.20.0.5:8081", {}), true);
  assert.equal(isOriginAllowed("http://172.40.0.5:8081", {}), false);
  assert.equal(isOriginAllowed("https://evil.example", {}), false);
  assert.equal(isOriginAllowed("http://localhost.evil.example", {}), false);
});

test("giới hạn JSON: nhỏ theo mặc định, chỉ route cần dữ liệu lớn được nới", () => {
  const big = [
    ["POST", "/api/ai/chat"], ["POST", "/api/ai/draft"], ["POST", "/api/ai/translate-media"],
    ["POST", "/api/studysets"], ["PUT", "/api/studysets/12"],
    ["POST", "/api/exams"], ["PUT", "/api/exams/7"], ["POST", "/api/exams/7/practice"],
    ["POST", "/api/live-exams/3/heartbeat"], ["POST", "/api/live-exams/3/submit"],
  ];
  for (const [method, path] of big) assert.equal(bodyLimitFor(method, path, {}), LARGE_LIMIT, `${method} ${path}`);
  const small = [
    ["POST", "/api/auth/login"], ["PATCH", "/api/users/profile"], ["POST", "/api/economy/buy"],
    ["POST", "/api/payments/webhook/payos"], ["POST", "/api/studysets/12/complete"], ["POST", "/api/folders"],
    ["POST", "/api/live-exams/3/violation"], ["PUT", "/api/exams/7/extra/x"],
  ];
  for (const [method, path] of small) assert.equal(bodyLimitFor(method, path, {}), DEFAULT_LIMIT, `${method} ${path}`);
  assert.equal(bodyLimitFor("POST", "/api/admin/textbooks", {}), ADMIN_LIMIT);
  assert.equal(bodyLimitFor("POST", "/api/ai/chat", { JSON_LIMIT_LARGE_MB: "8" }), 8 * 1024 * 1024);
  assert.equal(bodyLimitFor("POST", "/api/auth/login", { JSON_LIMIT_MB: "4" }), 4 * 1024 * 1024);
});

/** Máy chủ thử: thân JSON theo route, một route đăng nhập có giới hạn lượt thất bại, CORS như server.js. */
async function withServer(run, { max = 3, env = {}, policy = "failures" } = {}) {
  const app = express();
  app.use(cors({ origin: (origin, done) => done(null, isOriginAllowed(origin, env)) }));
  app.use(jsonBody);
  const config = { enabled: true, windowMs: 60000, failedAttempts: max, mailRequests: max };
  app.post("/api/auth/login", rateLimit({ name: "t-login", policy, max, config }), (req, res) =>
    req.body.password === "ok" ? res.json({ ok: true }) : res.status(401).json({ message: "Sai mật khẩu" })
  );
  app.post("/api/ai/chat", (req, res) => res.json({ size: JSON.stringify(req.body).length }));
  app.post("/api/echo", (req, res) => res.json({ got: req.body, raw: req.rawBody?.length }));
  app.use(bodyErrorHandler);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, headers = {}) =>
    fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  try {
    await run({ post, base });
  } finally {
    server.close();
  }
}

test("đăng nhập: chỉ lượt sai tính vào hạn mức, đăng nhập đúng không tốn lượt", async () => {
  await withServer(async ({ post }) => {
    for (let i = 0; i < 5; i += 1) assert.equal((await post("/api/auth/login", { password: "ok" })).status, 200);
    for (let i = 0; i < 3; i += 1) assert.equal((await post("/api/auth/login", { password: "bad" })).status, 401);
    const blocked = await post("/api/auth/login", { password: "ok" });
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    const body = await blocked.json();
    assert.equal(body.code, "RATE_LIMITED");
    assert.match(body.message, /đợi khoảng \d+ phút/);
  });
});

test("endpoint gửi thư: mọi lượt đều tính", async () => {
  await withServer(async ({ post }) => {
    for (let i = 0; i < 3; i += 1) assert.equal((await post("/api/auth/login", { password: "ok" })).status, 200);
    assert.equal((await post("/api/auth/login", { password: "ok" })).status, 429);
  }, { policy: "requests" });
});

test("thân JSON: route thường bị chặn 413 dạng JSON, route AI nhận dữ liệu lớn, JSON hỏng trả 400 JSON", async () => {
  await withServer(async ({ post }) => {
    const filler = "x".repeat(3 * 1024 * 1024);
    const tooBig = await post("/api/echo", { filler });
    assert.equal(tooBig.status, 413);
    assert.match((await tooBig.json()).message, /quá lớn/);
    const ai = await post("/api/ai/chat", { filler });
    assert.equal(ai.status, 200);
    assert.ok((await ai.json()).size > 3 * 1024 * 1024);
    const broken = await post("/api/echo", "{ khong phai json");
    assert.equal(broken.status, 400);
    assert.match((await broken.json()).message, /không hợp lệ/);
    const ok = await (await post("/api/echo", { a: 1 })).json();
    assert.deepEqual(ok.got, { a: 1 });
    assert.equal(ok.raw, JSON.stringify({ a: 1 }).length, "rawBody phải còn nguyên cho webhook thanh toán");
  });
});

test("CORS qua HTTP: web được phép, origin lạ không nhận header, yêu cầu không Origin vẫn chạy", async () => {
  const env = { NODE_ENV: "production", FRONTEND_URL: "https://ggquiz.example" };
  await withServer(async ({ post }) => {
    const allowed = await post("/api/echo", {}, { origin: "https://ggquiz.example" });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "https://ggquiz.example");
    const foreign = await post("/api/echo", {}, { origin: "https://evil.example" });
    assert.equal(foreign.headers.get("access-control-allow-origin"), null);
    assert.equal((await post("/api/echo", {})).status, 200);
  }, { env });
});
