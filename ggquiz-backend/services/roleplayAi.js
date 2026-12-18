// Gọi Gemini cho phòng hội thoại. Model trả JSON hỏng hay thiếu thì thử model kế tiếp.
const { getGenAI, generateJson } = require("./geminiClient");
const { HttpError } = require("./httpError");
const { companionName } = require("../domain/companions");
const { AI } = require("../domain/roleplay/config");

async function askTutor(companion, { system, contents }, accept) {
  let genAI;
  try {
    genAI = getGenAI();
  } catch {
    throw new HttpError(502, "Chưa cấu hình GEMINI_API_KEY trên server.");
  }
  const { output } = await generateJson(genAI, {
    system,
    contents,
    accept,
    temperature: AI.temperature,
    maxOutputTokens: AI.maxOutputTokens,
    budgetMs: AI.budgetMs,
    attemptMs: AI.attemptMs,
    label: "roleplay",
  });
  if (!output) {
    throw new HttpError(502, `${companionName(companion)} chưa trả lời được lúc này. Vui lòng thử lại.`);
  }
  return output;
}

module.exports = { askTutor };
