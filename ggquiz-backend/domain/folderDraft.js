// "Tạo tự động" Hành trang thám hiểm cùng Siêu thú: AI thiết kế tên, lời giới thiệu và chuỗi chặng từ dễ đến khó,
// ghép học liệu có sẵn (bộ thẻ, bí kíp, sách) và sinh bộ thẻ / bí kíp mới khi cần. Hàm thuần túy: dựng danh sách
// ứng viên cho lời dặn và kiểm tra bản nháp AI trả về (test/folderDraft.test.js). Không ghi gì vào cơ sở dữ liệu:
// web lưu bản nháp qua POST /folders, /studysets, /exams và /folders/:id/items như khi tạo thủ công.
const { plainText, buildStudySetDraft } = require("./studySetContent");
const { buildExamDraft } = require("./examDraft");
const { BACKPACKS } = require("./folderItem");

const LIMITS = { stages: 12, newDecks: 3, newDeckCards: 20, newExams: 2, newExamQuestions: 15 };

// Mã trò chơi của chặng (web: components/games/gameCatalog.js) -> tính năng bị khóa (domain/shop.js)
const GAME_FEATURES = {
  "bang-bang": "game_bang_bang",
  "valorant-listen": "game_javalorant",
  "wind-blade": "game_wind_blade",
  "magic-duel": "game_magic_duel",
};

const REF_PREFIX = { deck: "D", exam: "E", book: "B" };

/** Một dòng ứng viên trong lời dặn: "D12 | Bộ thẻ: Animals A2 | 20 thẻ | của bạn". */
function candidateLine(item) {
  const parts = [`${REF_PREFIX[item.type]}${item.id}`, `${{ deck: "Bộ thẻ", exam: "Bí kíp", book: "Sách" }[item.type]}: ${item.title}`];
  if (item.type === "deck") parts.push(`${item.count} thẻ`);
  if (item.type === "exam") parts.push(`${item.count} câu`, item.grade || "");
  if (item.type === "book") parts.push(`${item.grade || ""} ${item.subject || ""}`.trim(), item.pages ? `${item.pages} trang` : "");
  if (item.mine) parts.push("của bạn");
  return parts.filter(Boolean).join(" | ");
}

function instruction(candidates, games) {
  const list = candidates.length ? candidates.map(candidateLine).join("\n") : "(chưa có học liệu nào)";
  const gameRule = games.length
    ? `- "game" chỉ được dùng các mã: ${games.join(", ")} (bang-bang: luyện nói, valorant-listen: luyện nghe, wind-blade: luyện gõ, magic-duel: luyện đọc), và phải gắn với một bộ thẻ: "deck" là mã ứng viên (D..) hoặc "#n" = chặng thứ n (đếm từ 1) là bộ thẻ mới đã tạo ở trước.`
    : `- Người dùng chưa mở khóa trò chơi kỹ năng nào: KHÔNG dùng chặng "game".`;
  return `Nhiệm vụ: thiết kế một HÀNH TRANG THÁM HIỂM (lộ trình học gồm các chặng, đi lần lượt từ dễ đến khó).
Mẫu:
{"action":"create","name":"Tên hành trang hấp dẫn","description":"Lời giới thiệu cuốn hút 1-2 câu","backpack":"classic","stages":[
{"type":"deck","ref":"D12","note":"Vì sao chặng này"},
{"type":"deck","new":{"title":"...","description":"...","sourceLanguage":"en","targetLanguages":["vi"],"cards":[{"term":"...","definitions":["..."]}]},"note":"..."},
{"type":"game","game":"magic-duel","deck":"#2","note":"..."},
{"type":"exam","ref":"E5","note":"..."},
{"type":"exam","new":{"title":"...","grade":"Lớp 10","durationMinutes":15,"sections":[{"title":"Phần 1","tasks":[{"type":"mcq","instruction":"Chọn đáp án đúng.","passage":"","questions":[{"prompt":"...","options":["...","...","...","..."],"answer":"A","explanation":"..."}]}]}]},"note":"..."},
{"type":"book","ref":"B3","pageFrom":10,"pageTo":24,"note":"..."}
]}
- 4 đến ${LIMITS.stages} chặng, sắp xếp từ làm quen (bộ thẻ) -> luyện kỹ năng (trò chơi) -> kiểm tra (bí kíp), sách đọc chen ở chỗ hợp lý.
- ƯU TIÊN dùng học liệu có sẵn trong danh sách ứng viên dưới đây khi đúng chủ đề ("ref" là mã ở đầu dòng, chép đúng). Không bịa mã.
- Chỉ tạo nội dung mới ("new") khi không có học liệu phù hợp: tối đa ${LIMITS.newDecks} bộ thẻ mới (mỗi bộ 8 đến ${LIMITS.newDeckCards} thẻ, quy tắc như khi soạn bộ thẻ) và ${LIMITS.newExams} bí kíp mới (mỗi bí kíp 5 đến ${LIMITS.newExamQuestions} câu trắc nghiệm mcq, answer là "A".."D", có explanation).
${gameRule}
- "book": pageFrom / pageTo là số trang trong tệp PDF (bỏ trống cả hai = cả cuốn), không vượt số trang của sách.
- backpack là một trong: ${[...BACKPACKS].join(", ")} (classic: cổ điển, forest: rừng xanh, azure: biển xanh, ember: lửa đỏ) hợp với chủ đề.
- name tối đa 80 ký tự, description tối đa 300 ký tự, note mỗi chặng một câu ngắn bằng tiếng Việt.

Học liệu ứng viên (người dùng mở được):
${list}`;
}

const asRef = (raw, type) => {
  const match = new RegExp(`^${REF_PREFIX[type]}(\\d+)$`, "i").exec(String(raw || "").trim());
  return match ? Number(match[1]) : null;
};

function readRange(stage, pages) {
  const toPage = (raw) => {
    const value = Number(raw);
    return Number.isInteger(value) && value >= 1 && (!pages || value <= pages) ? value : null;
  };
  let pageFrom = toPage(stage.pageFrom);
  let pageTo = toPage(stage.pageTo);
  if (pageFrom && pageTo && pageTo < pageFrom) [pageFrom, pageTo] = [pageTo, pageFrom];
  if (!pageFrom && pageTo) pageFrom = 1;
  if (pageFrom && !pageTo) pageTo = pages || null;
  return { pageFrom, pageTo };
}

/**
 * Bản nháp hợp lệ, hoặc null để thử model khác.
 * `candidates`: [{ type: "deck"|"exam"|"book", id, title, count?, pages? }], `games`: mã trò chơi đã mở khóa.
 * Chặng trỏ tới mã không có trong danh sách, trò chơi chưa mở, trùng lặp... đều bị bỏ.
 */
function buildFolderDraft(data, { candidates = [], games = [], languages } = {}) {
  if (!data || typeof data !== "object" || data.action !== "create") return null;
  const known = new Map(candidates.map((item) => [`${item.type}:${item.id}`, item]));
  const allowedGames = new Set(games);
  const stages = [];
  const seen = new Set();
  let newDecks = 0;
  let newExams = 0;

  for (const raw of Array.isArray(data.stages) ? data.stages : []) {
    if (stages.length >= LIMITS.stages) break;
    if (!raw || typeof raw !== "object") continue;
    const note = plainText(raw.note, 200);
    const type = String(raw.type || "");

    if ((type === "deck" || type === "exam") && raw.new && typeof raw.new === "object") {
      if (type === "deck" && newDecks < LIMITS.newDecks) {
        const deck = buildStudySetDraft(raw.new, languages);
        if (!deck) continue;
        deck.cards = deck.cards.slice(0, LIMITS.newDeckCards);
        newDecks += 1;
        stages.push({ type, note, newDeck: deck });
      } else if (type === "exam" && newExams < LIMITS.newExams) {
        const exam = buildExamDraft(raw.new);
        if (!exam) continue;
        exam.questions = exam.questions.slice(0, LIMITS.newExamQuestions);
        newExams += 1;
        stages.push({ type, note, newExam: exam });
      }
      continue;
    }

    if (type === "deck" || type === "exam" || type === "book") {
      const id = asRef(raw.ref, type);
      const item = id && known.get(`${type}:${id}`);
      if (!item) continue;
      const range = type === "book" ? readRange(raw, item.pages) : { pageFrom: null, pageTo: null };
      const key = `${type}:${id}:${range.pageFrom || ""}-${range.pageTo || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stages.push({ type, note, ref: { id, title: item.title, count: item.count ?? null, pages: item.pages ?? null }, ...range });
      continue;
    }

    if (type === "game") {
      const game = String(raw.game || "");
      if (!allowedGames.has(game)) continue;
      const deckRef = String(raw.deck || "").trim();
      const local = /^#(\d+)$/.exec(deckRef);
      let deck = null;
      if (local) {
        // "#n" theo số chặng AI viết; đổi sang chỉ số trong danh sách đã lọc
        const target = stages[Number(local[1]) - 1] || stages.filter((item) => item.newDeck).at(-1);
        if (target?.newDeck) deck = { stage: stages.indexOf(target) };
      } else {
        const id = asRef(deckRef, "deck");
        const item = id && known.get(`deck:${id}`);
        if (item) deck = { id, title: item.title };
      }
      if (!deck) continue;
      const key = `game:${game}:${deck.id ?? `#${deck.stage}`}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stages.push({ type, note, game, deck });
    }
  }
  if (!stages.length) return null;
  return {
    name: plainText(data.name, 80) || "Hành trang mới",
    description: plainText(data.description, 300),
    backpack: BACKPACKS.has(data.backpack) ? data.backpack : "classic",
    stages,
  };
}

/** Từ khóa để chọn học liệu công khai liên quan: các chữ dài từ 3 ký tự, bỏ từ nối phổ biến. */
const STOP = new Set(["tạo", "giúp", "mình", "cho", "hành", "trang", "lộ", "trình", "học", "các", "những", "một", "với", "về", "the", "and", "for"]);
function keywordsOf(message) {
  return [...new Set(String(message || "").toLowerCase().split(/[^\p{L}\p{N}]+/u))]
    .filter((word) => word.length >= 3 && !STOP.has(word))
    .slice(0, 8);
}

module.exports = { LIMITS, GAME_FEATURES, candidateLine, instruction, buildFolderDraft, keywordsOf };
