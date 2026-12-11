// Kết nối Gemini dùng chung cho chat, biên soạn bản nháp và chấm tự luận
const { GoogleGenerativeAI } = require("@google/generative-ai");

const GEMINI_MODELS = [
  process.env.GEMINI_MODEL,
  // Ưu tiên model còn phục vụ generateContent ổn định trên key hiện tại
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-flash-latest",
].filter(Boolean);

// Model chuyên chép lời, dùng khi các model chat không nhận được âm thanh (Google hay quá tải riêng
// phần này trong khi yêu cầu chữ vẫn chạy). Nó chỉ chép lời, không làm theo lời dặn.
const TRANSCRIBE_MODEL = "gemini-3.5-transcribe";

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_GEMINI_KEY");
  }
  return new GoogleGenerativeAI(apiKey);
}

function withTimeout(promise, ms, label = "timeout") {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const isAudioPart = (part) => Boolean(part.inlineData?.mimeType.startsWith("audio/"));

/**
 * Thay mỗi tệp âm thanh bằng bản chép lời để model chat xử lý như văn bản.
 * Ngay sau mỗi tệp phải là nhãn "[Đính kèm: tên]".
 * `transcripts` rỗng nghĩa là không chép được tệp nào; `outOfQuota` là đã hết lượt chép lời trong ngày.
 */
async function transcribeAudioParts(genAI, parts) {
  const next = [];
  const transcripts = [];
  let outOfQuota = false;
  for (let index = 0; index < parts.length; index += 1) {
    if (!isAudioPart(parts[index])) {
      next.push(parts[index]);
      continue;
    }
    const name = parts[index + 1]?.text?.match(/^\[Đính kèm: ([\s\S]*)\]$/)?.[1] || "âm thanh";
    index += 1;
    try {
      const model = genAI.getGenerativeModel({ model: TRANSCRIBE_MODEL });
      const result = await withTimeout(model.generateContent([parts[index - 1]]), 30000, "Transcribe timeout");
      const text = String(result?.response?.text?.() || "").trim();
      if (text) transcripts.push({ name, text });
      next.push({
        text: text
          ? `\n\n[Lời thoại chép tự động từ tệp âm thanh ${name}]\n<<<\n${text}\n>>>\n(Bạn chỉ có bản chép chữ, không nghe được giọng. Nếu câu hỏi cần nghe giọng, ví dụ nhận xét phát âm, hãy nói rõ điều này.)`
          : `\n\n[Tệp âm thanh ${name} không có lời thoại nghe được. Hãy báo cho người dùng.]`,
      });
    } catch (error) {
      console.warn(`Transcribe failed (${name}):`, error.message);
      outOfQuota ||= /PerDay/.test(error.message);
      next.push({ text: `\n\n[Chưa chép được lời của tệp âm thanh ${name}. Hãy báo cho người dùng thử gửi lại tệp này sau ít phút.]` });
    }
  }
  return { parts: next, transcripts, outOfQuota };
}

module.exports = {
  GEMINI_MODELS,
  TRANSCRIBE_MODEL,
  getGenAI,
  withTimeout,
  isAudioPart,
  transcribeAudioParts,
};
