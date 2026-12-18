// Luật dùng chung (hạng, XP, Siêu thú, mã báo cáo, chấm điểm, phòng thi...) nằm MỘT nơi: shared/rules/*.js.
// Backend nạp thẳng từ đó; web thêm lớp hiển thị (tên đã dịch, khung ảnh, nhãn) lên trên; admin còn nhãn riêng.
// Kiểm thử này bảo đảm các lớp hiển thị không lệch khỏi luật gốc (id, mã, mốc, số XP), và backend / web / admin
// vẫn nối đúng vào shared. Phần hiển thị riêng của web (tranh, hiệu ứng) cố ý không so.
const test = require("node:test");
const assert = require("node:assert/strict");
const { register } = require("node:module");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

register(pathToFileURL(path.join(__dirname, "helpers", "webModuleHook.mjs")));

const ROOT = path.join(__dirname, "..", "..");
const loadApp = (project, name) => import(pathToFileURL(path.join(ROOT, project, "src", "domain", `${name}.js`)).href);
const loadWeb = (name) => loadApp("ggquiz-web", name);
const backend = (name) => require(`../domain/${name}`);

test("hạng: web khớp backend về id, tên, mốc XP và thưởng lên hạng", async () => {
  const web = await loadWeb("ranks");
  const pick = (list) => list.map(({ id, name, min }) => ({ id, name, min }));
  assert.deepEqual(pick(web.RANKS), pick(backend("ranks").RANKS));
  assert.equal((await loadWeb("rewards")).RANK_UP_COIN, backend("ranks").RANK_UP_COIN);
});

test("Siêu thú đại diện: web khớp backend về id, tên và hạng mở khóa", async () => {
  const web = await loadWeb("agents");
  const pick = (list) => list.map(({ id, name, tier }) => ({ id, name, tier }));
  assert.deepEqual(pick(web.AGENTS_CATALOG), pick(backend("agents").AGENTS_CATALOG));
});

test("thưởng XP: bảng hiển thị của web khớp REWARDS của backend", async () => {
  const web = await loadWeb("rewards");
  const { REWARDS, COIN_PER_XP } = backend("rewards");
  assert.equal(web.COIN_PER_XP, COIN_PER_XP);
  // Thứ tự các dòng của web
  const order = [
    "CREATE_SET", "SET_COMPLETE", "CREATE_EXAM", "PRACTICE", "CREATE_BACKPACK",
    "STAGE_COMPLETE", "BACKPACK_COMPLETE", "BOOK_COMPLETE", "ROLEPLAY",
  ];
  assert.equal(web.EARN_RULES.length, order.length);
  order.forEach((key, index) => {
    const rule = web.EARN_RULES[index];
    assert.equal(rule.xp, REWARDS[key].xp, `${key}: số XP`);
    if (REWARDS[key].perDay) {
      assert.match(rule.limit, new RegExp(`\\b${REWARDS[key].perDay}\\b`), `${key}: giới hạn mỗi ngày`);
    }
  });
  assert.equal(Object.keys(REWARDS).length, order.length, "backend có thêm khoản thưởng mà web chưa liệt kê");
});

test("mốc lượt lưu: web khớp backend", async () => {
  const web = await loadWeb("rewards");
  const { reachedMilestones } = backend("rewards");
  assert.deepEqual(web.SAVE_THRESHOLDS, [5, 15, 30, 50, 100]);
  const [decks, scrolls] = web.SAVE_MILESTONES;
  // Mốc đạt được khi lượt lưu vừa chạm từng ngưỡng, và mốc lặp mỗi 100 lượt sau 100
  const fromBackend = (category) => ({
    steps: web.SAVE_THRESHOLDS.map((threshold) => reachedMilestones(category, threshold).at(-1).xp),
    beyond: reachedMilestones(category, 200).at(-1).xp,
  });
  assert.deepEqual({ steps: decks.steps, beyond: decks.beyond }, fromBackend("studyset"));
  for (const category of ["exam", "folder"]) {
    assert.deepEqual({ steps: scrolls.steps, beyond: scrolls.beyond }, fromBackend(category));
  }
});

test("Siêu thú hộ mệnh: loài, giá trứng, chuyên ngành và gói sạc khớp backend", async () => {
  const web = await loadWeb("companions");
  const b = backend("companions");
  assert.deepEqual(Object.keys(web.SPECIES), Object.keys(b.SPECIES));
  for (const id of Object.keys(b.SPECIES)) {
    assert.equal(web.SPECIES[id].name, b.SPECIES[id].name, `${id}: tên`);
    assert.equal(web.SPECIES[id].egg, b.SPECIES[id].egg, `${id}: trứng thấp nhất`);
  }
  assert.deepEqual(Object.keys(web.DOMAINS), Object.keys(b.DOMAINS));
  for (const id of Object.keys(b.DOMAINS)) assert.equal(web.DOMAINS[id].title, b.DOMAINS[id].title, `${id}: tên lĩnh vực`);
  for (const pack of web.OVERCHARGE) assert.equal(pack.price, b.OVERCHARGE[pack.id].price, `gói ${pack.id}`);
  assert.deepEqual(web.OVERCHARGE.map((pack) => pack.id), Object.keys(b.OVERCHARGE));
  for (const key of ["MAX_LEVEL", "MAX_STARS", "FUSION", "FUSION_NAME"]) assert.deepEqual(web[key], b[key], key);
});

test("Hợp thể: ô, giá và hệ số cộng hưởng khớp backend", async () => {
  const web = await loadWeb("gattai");
  const b = backend("gattai");
  for (const key of ["GATTAI_SLOTS", "GATTAI_PRICE", "RESONANCE"]) assert.deepEqual(web[key], b[key], key);
  const names = ["Sư Tử Cuồng Nộ", "Cá Mập Biển Sâu", "Đại Bàng Kiêu Hãnh", "Bò Tót Dũng Mãnh", "Hào Hoa Cọp Trắng"];
  assert.equal(web.gattaiName(names), b.gattaiName(names));
  assert.equal(web.gattaiName(["Sư Tử", "Sư Tử"]), b.gattaiName(["Sư Tử", "Sư Tử"]));
});

test("báo cáo và góp ý: mã lý do, nhóm, trạng thái giống nhau ở backend, web và admin", async () => {
  const b = backend("support");
  const web = await loadWeb("support");
  const admin = await loadApp("ggquiz-admin", "support");
  assert.deepEqual(web.REPORT_REASONS.map((item) => item.value), b.REPORT_REASONS);
  assert.deepEqual(Object.keys(admin.REASON_LABELS), b.REPORT_REASONS);
  assert.deepEqual(web.FEEDBACK_CATEGORIES.map((item) => item.value), b.FEEDBACK_CATEGORIES);
  assert.deepEqual(Object.keys(admin.CATEGORY_LABELS), b.FEEDBACK_CATEGORIES);
  assert.deepEqual(admin.STATUS_OPTIONS.map((item) => item.value), b.SUPPORT_STATUSES);
  assert.equal(web.MAX_EVIDENCE, b.MAX_EVIDENCE);
  assert.equal(web.MAX_EVIDENCE_MB, b.MAX_EVIDENCE_MB);
});

test("vai trò: admin dùng đúng hai vai trò và nhãn của backend", async () => {
  const b = backend("roles");
  const admin = await loadApp("ggquiz-admin", "roles");
  assert.deepEqual(admin.ROLE_OPTIONS.map((item) => item.value), [b.ADMIN, b.USER]);
  assert.equal(admin.roleLabel(b.ADMIN), "Quản trị viên");
  assert.equal(admin.roleLabel(b.USER), "Người dùng");
  assert.equal(admin.roleLabel("TEACHER"), "Người dùng");
});

test("vật phẩm trang trí: các ô khớp backend", async () => {
  const web = await loadWeb("cosmetics");
  assert.deepEqual(web.SLOTS.map((slot) => slot.id), backend("cosmetics").SLOTS);
});

test("thông tin đề thi: giới hạn độ dài, thời lượng khớp backend", async () => {
  const web = await loadWeb("examMeta");
  const b = backend("examMeta");
  for (const key of ["GRADE_MAX_LENGTH", "SUBJECT_MAX_LENGTH", "MIN_DURATION", "MAX_DURATION"]) assert.equal(web[key], b[key], key);
});

test("chấm điểm: bản web cho kết quả y hệt backend trên cùng một đề", async () => {
  const web = await loadWeb("examScoringEngine");
  const b = backend("examScoringEngine");
  assert.equal(web.PART_MAX_POINTS, b.PART_MAX_POINTS);
  assert.equal(web.MANUAL_SCALE, b.MANUAL_SCALE);
  const options = ["Một", "Hai", "Ba", "Bốn"];
  const questions = [
    { id: 1, type: "mcq", correctKey: "A", options, meta: { sectionId: "s1", taskId: "t1" } },
    { id: 2, type: "mcq", correctKey: "B", options, meta: { sectionId: "s1", taskId: "t1" } },
    { id: 3, type: "fill", correctKey: "cat", meta: { sectionId: "s1", taskId: "t2" } },
    { id: 4, type: "essay", correctKey: "", meta: { sectionId: "s2", taskId: "t3" } },
    { id: 5, type: "listening", correctKey: "C", options, audioUrl: "a.mp3" },
  ];
  const cases = [
    {},
    { 1: "A", 2: "B", 3: "CAT", 4: "bài luận", 5: "c" },
    { 1: "b", 2: { value: "B" }, 3: "dog", 4: "   ", 5: "" },
  ];
  for (const answers of cases) {
    assert.deepEqual(web.scoreExam(questions, answers, { 4: 7.5 }), b.scoreExam(questions, answers, { 4: 7.5 }));
  }
  assert.deepEqual(web.scoreExam([], {}), b.scoreExam([], {}));
});

test("phòng thi trực tiếp: điều kiện chặn bắt đầu / kết thúc / hủy giống nhau", async () => {
  const web = await loadWeb("liveExamGuards");
  const b = backend("liveExamGuards");
  const states = [];
  for (const status of ["lobby", "live", "ended"]) {
    for (const total of [0, 3]) {
      for (const finished of [0, 3]) {
        for (const remainingSeconds of [0, 90]) states.push({ status, total, finished, remainingSeconds });
      }
    }
  }
  for (const state of states) assert.deepEqual(web.liveExamBlocks(state), b.liveExamBlocks(state), JSON.stringify(state));
});

test("shared/: backend nạp đúng luật gốc, không còn bản chép riêng", async () => {
  const load = (name) => import(pathToFileURL(path.join(ROOT, "shared", "rules", `${name}.js`)).href);
  assert.equal(backend("ranks").RANKS, (await load("ranks")).RANK_TIERS);
  assert.equal(backend("agents").AGENTS_CATALOG, (await load("agents")).AGENT_TIERS);
  assert.equal(backend("rewards").REWARDS, (await load("rewards")).REWARDS);
  assert.equal(backend("support").REPORT_REASONS, (await load("support")).REPORT_REASONS);
  assert.equal(backend("gattai").GATTAI_SLOTS, (await load("gattai")).GATTAI_SLOTS);
  assert.equal(backend("liveExamGuards").liveExamBlocks, (await load("liveExamGuards")).liveExamBlocks);
  assert.equal(backend("examScoringEngine").scoreExam, (await load("examScoringEngine")).scoreExam);
});

test("shared/: không import gì ngoài shared (để mobile và Node dùng thẳng được)", async () => {
  const fs = require("node:fs");
  const dir = path.join(ROOT, "shared", "rules");
  for (const file of fs.readdirSync(dir)) {
    const source = fs.readFileSync(path.join(dir, file), "utf8");
    const imports = [...source.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+["']([^"']+)["']/gm)].map((match) => match[1]);
    assert.deepEqual(imports.filter((spec) => !spec.startsWith("./")), [], `${file} import ngoài shared`);
  }
});
