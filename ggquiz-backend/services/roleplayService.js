// Luyện hội thoại hai chiều cùng Siêu thú: mở cuộc gọi, đáp lời kèm phân tích, hỏi nhanh ngoài vai.
// Mỗi lần gọi AI dùng một lượt của Siêu thú đang gọi; lỗi thì hoàn lại lượt.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const roster = require("./companionRoster");
const quota = require("./companionQuotaService");
const studySets = require("./studySetService");
const rewards = require("./roleplayRewardService");
const { askTutor } = require("./roleplayAi");
const companionRules = require("../domain/companions");
const { dailyCap } = require("../domain/companionEnergy");
const catalog = require("../domain/roleplay/catalog");
const prompts = require("../domain/roleplay/prompt");
const { readTutorTurn, readAnalysis, readAside } = require("../domain/roleplay/reply");
const { spokenTurns, maxTurns, nextEase } = require("../domain/roleplay/rules");
const { LIMITS, LEVELS } = require("../domain/roleplay/config");
const { plainText } = require("../domain/studySetContent");

const CHANGED = "Cuộc hội thoại vừa thay đổi ở nơi khác. Hãy thử lại.";
const MAX_HESITATION_MS = 600000;

/** Thuật ngữ của bộ thẻ người học đã chọn (phải là bộ họ được xem). */
async function deckOf(userId, studySetId) {
  const set = await studySets.getForViewer(studySetId, userId);
  const terms = set.cards
    .map((card) => ({ term: plainText(card.term, 120), definition: plainText(card.definitions[0], 200) }))
    .filter((card) => card.term)
    .slice(0, LIMITS.deckTerms);
  return { id: set.id, title: plainText(set.title, 200), terms };
}

async function setup(userId, { companionId, studySetId } = {}) {
  await roster.ensureCompanions(userId);
  const companion = companionId
    ? await roster.requireOwn(userId, companionId)
    : await roster.activeCompanion(userId);
  const deck = studySetId ? await deckOf(userId, studySetId) : null;
  return {
    companionId: companion.id,
    levels: LEVELS,
    tracks: catalog.tracksFor(companion),
    deck: deck && { id: deck.id, title: deck.title, count: deck.terms.length },
    customLimit: LIMITS.customScenario,
  };
}

/** Năng lượng còn lại của Siêu thú sau một lần gọi AI, để màn hình cập nhật ngay. */
async function quotaView(companion) {
  const fresh = (await prisma.userCompanion.findUnique({ where: { id: companion.id } })) || companion;
  return {
    companionId: companion.id,
    usage: (await quota.usageOf([companion.id])).get(companion.id),
    energy: quota.energyOf(fresh),
    limits: { day: companionRules.dailyLimit(companion), cap: dailyCap(companionRules.dailyLimit(companion)) },
    unlimited: companionRules.isOvercharged(companion),
  };
}

/** Giữ một lượt hỏi trong lúc làm `work`; hỏng ở bất cứ bước nào thì trả lại lượt. */
async function withQuota(userId, companionId, work) {
  const { companion, release } = await quota.reserveQuestion(userId, { companionId });
  try {
    const result = await work(companion);
    return { ...result, quota: await quotaView(companion) };
  } catch (error) {
    await release();
    throw error;
  }
}

function present(session) {
  const { userId: _userId, deck, version: _version, turns, ...rest } = session;
  return {
    ...rest,
    turns,
    voice: catalog.SPOKEN[session.language],
    deck: deck && { title: deck.title, terms: deck.terms.map((card) => card.term) },
    maxTurns: maxTurns(session),
    spoken: spokenTurns(turns).length,
  };
}

async function own(userId, rawId) {
  const session = await prisma.roleplaySession.findFirst({
    where: { id: parseId(rawId, "Mã cuộc hội thoại"), userId },
  });
  if (!session) throw new HttpError(404, "Không tìm thấy cuộc hội thoại này");
  return session;
}

async function openSession(userId, rawId) {
  const session = await own(userId, rawId);
  if (session.status !== "active") throw new HttpError(409, "Cuộc hội thoại đã kết thúc");
  if (session.turns.length >= LIMITS.entries) {
    throw new HttpError(409, "Cuộc hội thoại đã quá dài. Hãy kết thúc để xem tổng kết.", { code: "ROLEPLAY_FULL" });
  }
  return session;
}

/** Ghi chỉ khi cuộc hội thoại chưa bị lần gửi khác thay đổi. */
async function save(session, data) {
  const done = await prisma.roleplaySession.updateMany({
    where: { id: session.id, version: session.version, status: "active" },
    data: { ...data, version: { increment: 1 } },
  });
  if (!done.count) throw new HttpError(409, CHANGED);
}

function readChoice(options, value, fallback, message) {
  if (value === undefined && fallback !== undefined) return fallback;
  if (!options.includes(value)) throw new HttpError(400, message);
  return value;
}

function readText(value, limit, message) {
  const text = String(value ?? "").trim();
  if (!text) throw new HttpError(400, message);
  if (text.length > limit) throw new HttpError(400, `Tối đa ${limit} ký tự cho một lần gửi`);
  return text;
}

async function start(userId, body = {}) {
  await roster.ensureCompanions(userId);
  const chosen = body.companionId
    ? await roster.requireOwn(userId, body.companionId)
    : await roster.activeCompanion(userId);
  const track = catalog.tracksFor(chosen).find((item) => item.id === body.track);
  if (!track) throw new HttpError(400, "Siêu thú này không luyện chuyên môn đó");
  const language = readChoice(track.languages.map((item) => item.id), body.language, undefined, "Ngôn ngữ luyện không hợp lệ");
  const scenario = track.scenarios.find((item) => item.id === body.scenarioId);
  if (!scenario) throw new HttpError(400, "Tình huống không hợp lệ");
  if (scenario.locked) {
    throw new HttpError(403, "Tình huống này cần Siêu thú cấp cao hơn", { code: "SCENARIO_LOCKED" });
  }
  const customScenario = scenario.needsText
    ? readText(body.customScenario, LIMITS.customScenario, "Vui lòng mô tả tình huống bạn muốn luyện")
    : null;
  let deck = null;
  if (scenario.needsDeck) {
    if (!body.studySetId) throw new HttpError(400, "Vui lòng chọn một bộ thẻ để luyện");
    deck = await deckOf(userId, body.studySetId);
    if (!deck.terms.length) throw new HttpError(400, "Bộ thẻ này chưa có thuật ngữ để luyện hội thoại");
  }

  const draft = {
    userId,
    companionId: chosen.id,
    species: chosen.species,
    track: track.id,
    language,
    explainLanguage: readChoice(track.explain, body.explainLanguage, "vi", "Ngôn ngữ giải thích không hợp lệ"),
    level: readChoice(LEVELS, body.level, "basic", "Mức thử thách không hợp lệ"),
    scenarioId: scenario.id,
    customScenario,
    studySetId: deck?.id || null,
    deck,
    targetTurns: scenario.turns,
    ease: 0,
    turns: [],
  };

  return withQuota(userId, chosen.id, async (companion) => {
    const tutor = await askTutor(companion, prompts.openingPrompt(companion, draft), (data) => readTutorTurn(data));
    const session = await prisma.roleplaySession.create({
      data: { ...draft, deck: deck || undefined, turns: [{ ...tutor, done: false }] },
    });
    return { session: present(session) };
  });
}

async function reply(userId, rawId, body = {}) {
  const session = await openSession(userId, rawId);
  const said = readText(body.text, LIMITS.text, "Bạn chưa nói gì");
  const turnNumber = spokenTurns(session.turns).length + 1;
  if (turnNumber > maxTurns(session)) {
    throw new HttpError(409, "Đã hết lượt của tình huống này. Hãy kết thúc để xem tổng kết.", { code: "ROLEPLAY_FULL" });
  }
  const hesitationMs = Math.min(MAX_HESITATION_MS, Math.max(0, Math.round(Number(body.hesitationMs)) || 0));

  return withQuota(userId, session.companionId, async (companion) => {
    const { tutor, analysis } = await askTutor(
      companion,
      prompts.turnPrompt(companion, session, said, turnNumber),
      (data) => {
        const next = readTutorTurn(data);
        return next && { tutor: next, analysis: readAnalysis(data.analysis, said) };
      }
    );
    if (analysis.verdict === "unclear") tutor.done = false;
    const turns = [
      ...session.turns,
      { role: "user", text: said, analysis, hintUsed: body.hintUsed === true, hesitationMs },
      tutor,
    ];
    const ease = nextEase(session.ease, turns);
    await save(session, { turns, ease });
    return { session: present({ ...session, turns, ease }) };
  });
}

async function ask(userId, rawId, body = {}) {
  const session = await openSession(userId, rawId);
  const question = readText(body.question, LIMITS.text, "Bạn chưa nhập câu hỏi");
  return withQuota(userId, session.companionId, async (companion) => {
    const aside = await askTutor(companion, prompts.asidePrompt(companion, session, question), readAside);
    const turns = [...session.turns, { role: "aside", question, ...aside }];
    await save(session, { turns });
    return { session: present({ ...session, turns }) };
  });
}

async function finish(userId, rawId, timeZone) {
  const session = await own(userId, rawId);
  const result = await rewards.finish(session, timeZone);
  return { ...result, savedSetId: session.savedSetId || null };
}

async function saveDeck(userId, rawId, body) {
  return rewards.saveDeck(await own(userId, rawId), body);
}

module.exports = { setup, start, reply, ask, finish, saveDeck };
