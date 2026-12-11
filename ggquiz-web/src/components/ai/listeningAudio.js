import { synthesizeAudioDataUrl } from "../../api/ttsApi";

/**
 * Câu nghe trong bản nháp chỉ có lời thoại (`script`). Ngay trước khi lưu đề: đọc lời thoại thành
 * âm thanh, và ghi lời thoại vào lời giải để thí sinh xem lại sau khi nộp bài.
 */
export async function attachListeningAudio(questions) {
  const audioByScript = new Map();
  const result = [];
  for (const { script, scriptLang, ...question } of questions) {
    if (!script) {
      result.push(question);
      continue;
    }
    if (!audioByScript.has(script)) {
      audioByScript.set(script, await synthesizeAudioDataUrl(script, scriptLang));
    }
    result.push({
      ...question,
      audioUrl: audioByScript.get(script),
      explanation: [question.explanation, `Lời thoại bài nghe: ${script}`].filter(Boolean).join("\n\n"),
    });
  }
  return result;
}
