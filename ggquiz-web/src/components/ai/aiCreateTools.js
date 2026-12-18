// Các công cụ biên soạn của Siêu thú hộ mệnh (bộ thẻ, bí kíp, hành trang) và cách nhận ra tin nhắn đang nhờ biên soạn.
import { Backpack, Decks, ScrollText } from "../icons";
import { definitionsOf, targetLanguagesOf } from "../../domain/cardLanguages";
import { t } from "../../i18n";

export const CREATE_TOOLS = {
  studyset: {
    get label() { return t("Tạo bộ thẻ"); },
    get noun() { return t("bộ thẻ"); },
    icon: Decks,
    get placeholder() { return t("Chủ đề, cấp độ, số thẻ... hoặc đính kèm tài liệu"); },
    get hint() {
      return t("Mình giúp bạn **tạo bộ thẻ** nhé! Cho mình biết chủ đề, cấp độ và số thẻ (ví dụ: *20 từ vựng du lịch trình độ A2*), hoặc gửi tài liệu, ảnh, đường link để mình soạn từ đó.");
    },
  },
  exam: {
    get label() { return t("Tạo bí kíp"); },
    get noun() { return t("bí kíp"); },
    icon: ScrollText,
    get placeholder() { return t("Chủ đề, lớp, số câu, thời gian... hoặc đính kèm tài liệu"); },
    get hint() {
      return t("Mình giúp bạn **tạo bí kíp** nhé! Cho mình biết chủ đề, khối lớp, số câu và thời gian (ví dụ: *Tiếng Anh lớp 10 Unit 3, 20 câu, 15 phút*), hoặc gửi tài liệu, ảnh, đường link để mình ra đề từ đó.");
    },
  },
  folder: {
    get label() { return t("Tạo hành trang"); },
    get noun() { return t("hành trang"); },
    icon: Backpack,
    get placeholder() { return t("Mục tiêu học, chủ đề, thời gian... ví dụ: ôn IELTS Speaking trong 2 tuần"); },
    get hint() {
      return t("Mình sẽ **thiết kế một hành trang thám hiểm** cho bạn: đặt tên, viết lời giới thiệu và xếp các chặng từ dễ đến khó, dùng bộ thẻ, bí kíp, sách và trò chơi kỹ năng sẵn có, thiếu thì mình soạn mới. Hãy cho mình biết mục tiêu (ví dụ: *ôn từ vựng du lịch tiếng Anh trong 1 tuần*).");
    },
  },
};

const VERB = "(?:biên soạn|soạn|tạo|lập|thiết kế|làm|viết|chuẩn bị|xây dựng|ra|create|make|generate|write|design|prepare|build)";
const FILLER =
  "(?:(?:thảo|giúp|cho|hộ|giùm|dùm|mình|tôi|em|thầy|cô|một|1|mấy|vài|bộ|bản|cái|file|ngay|thêm|lại|mới|a|an|the|me|new|\\d+)\\s+){0,6}";
const NOUNS = {
  studyset:
    "(?:học phần|bộ thẻ|thẻ bài|thẻ ghi nhớ|thẻ từ vựng|thẻ học|flash ?cards?|bộ từ vựng|danh sách từ vựng|study ?set|(?<=\\d )(?:từ vựng|từ mới|thuật ngữ|thẻ))",
  folder:
    "(?:hành trang|balo|ba lô|lộ trình học|lộ trình ôn|lộ trình|kế hoạch học|backpack|learning path|study path|roadmap)",
  exam:
    "(?:bí kíp|đề thi|đề kiểm tra|đề ôn|đề luyện|đề trắc nghiệm|đề(?= (?:\\d|tiếng|môn|toán|văn|về|lớp|unit))|bài kiểm tra|bài trắc nghiệm|câu trắc nghiệm|câu hỏi trắc nghiệm|quiz|exam)",
};
// Hỏi cách làm, hỏi nghĩa... thì không phải nhờ biên soạn
const QUESTION = /^(?:cách|làm sao|làm thế nào|hướng dẫn|tại sao|vì sao|how)|là gì|thế nào là|\?\s*$/u;
// "làm đề này giúp mình" là nhờ giải đề, không phải ra đề mới
const SOLVE = /làm[^.!?\n]*(?:bí kíp|đề|bài|quiz|exam)[^.!?\n]*(?: này| đó| sau| trên| dưới)(?![\p{L}])/u;

const normalize = (text) => String(text || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

function asksFor(value, type) {
  const request = new RegExp(`(?<![\\p{L}])${VERB} ${FILLER}${NOUNS[type]}`, "u").exec(value);
  if (request) {
    // "làm bài kiểm tra" là đi thi chứ không phải ra đề
    return !(request[0].startsWith("làm ") && /bài (?:kiểm tra|trắc nghiệm)$/u.test(request[0]));
  }
  // "Bí kíp Tiếng Anh lớp 10", "Bộ thẻ chủ đề động vật" (không có động từ)
  const bare =
    type === "exam" ? "(?:bí kíp|đề thi|đề kiểm tra)" : type === "folder" ? "(?:hành trang|lộ trình)" : "(?:flash ?cards?|bộ thẻ|học phần)";
  return new RegExp(`^(?:(?:một|1|bộ) )?${bare} (?:về|chủ đề|môn|unit|lớp|tiếng|toán|\\d)`, "u").test(value);
}

/** "studyset" | "exam" | "folder" | null */
export function detectCreateRequest(text) {
  const value = normalize(text);
  if (!value || SOLVE.test(value)) return null;
  // Câu hỏi vẫn là lời nhờ nếu có "được không", "giúp"...
  if (QUESTION.test(value) && !/(được không|được ko|nhé|giúp|can you)/u.test(value)) return null;
  // Nhắc cả hai thì lấy thứ được nêu trước: "tạo bí kíp từ bộ thẻ này" là tạo bí kíp
  const found = Object.keys(NOUNS)
    .filter((type) => asksFor(value, type))
    .map((type) => ({ type, at: value.search(new RegExp(NOUNS[type], "u")) }))
    .sort((a, b) => a.at - b.at);
  return found[0]?.type || null;
}

const REVISION =
  /^(?:thêm|bớt|bỏ|xóa|xoá|đổi|sửa|thay|tăng|giảm|làm lại|làm khó|làm dễ|tạo lại|soạn lại|viết lại|add|remove|change)(?![\p{L}])|(?:khó|dễ|dài|ngắn) hơn/u;

/** Tin nhắn ngay sau một bản nháp có đang nhờ chỉnh sửa bản nháp đó không. */
export function detectRevision(text, messages) {
  const last = [...messages].reverse().find((msg) => msg.role === "assistant");
  return last?.draft && REVISION.test(normalize(text)) ? last.draft.type : null;
}

/** Một chặng của bản nháp hành trang dạng chữ (cho lượt chỉnh sửa tiếp theo). */
function stageAsText(stage, index) {
  const head = `Chặng ${index + 1}`;
  if (stage.newDeck) return `${head} (bộ thẻ mới): ${stage.newDeck.title}, ${stage.newDeck.cards.length} thẻ`;
  if (stage.newExam) return `${head} (bí kíp mới): ${stage.newExam.title}, ${stage.newExam.questions.length} câu`;
  if (stage.type === "game") {
    const deck = stage.deck?.id ? `D${stage.deck.id}` : `#${(stage.deck?.stage ?? 0) + 1}`;
    return `${head} (trò chơi ${stage.game} trên ${deck})`;
  }
  const code = { deck: "D", exam: "E", book: "B" }[stage.type] || "";
  const pages = stage.pageFrom ? `, trang ${stage.pageFrom}-${stage.pageTo ?? ""}` : "";
  return `${head} (${code}${stage.ref?.id}): ${stage.ref?.title || ""}${pages}`;
}

/** Nội dung bản nháp dạng chữ, để Siêu thú hộ mệnh hiểu yêu cầu chỉnh sửa tiếp theo. */
export function draftAsText(draft) {
  if (draft.type === "folder") {
    return [`Bản nháp hành trang: ${draft.name}`, draft.description, ...draft.stages.map(stageAsText)]
      .filter(Boolean)
      .join("\n")
      .slice(0, 12000);
  }
  const lines = [`Bản nháp ${CREATE_TOOLS[draft.type]?.noun}: ${draft.title}`];
  if (draft.type === "exam") {
    lines.push([draft.subject, draft.grade, `${draft.durationMinutes} phút`].filter(Boolean).join(", "));
    let passage = "";
    let script = "";
    draft.questions.forEach((question, index) => {
      if (question.script && question.script !== script) {
        script = question.script;
        lines.push(`Lời thoại bài nghe: ${script}`);
      }
      if (question.passage && question.passage !== passage) {
        passage = question.passage;
        lines.push(`Đoạn văn: ${passage}`);
      }
      const options = question.options.map((option) => `${option.key}. ${option.text}`).join(" | ");
      lines.push(
        `Câu ${index + 1} (${question.type}): ${question.prompt}${options ? ` | ${options}` : ""}${
          question.correctKey ? ` | Đáp án: ${question.correctKey}` : ""
        }`
      );
    });
  } else {
    const targets = targetLanguagesOf(draft);
    // Ghi rõ mã ngôn ngữ để lượt chỉnh sửa giữ nguyên số cột và thứ tự
    if (targets.some(Boolean)) {
      lines.push(
        `sourceLanguage: ${draft.sourceLanguage || "?"}; targetLanguages: ${targets.join(", ")}`
      );
    }
    lines.push(...draft.cards.map((card) => `${card.term} = ${definitionsOf(card).join(" | ")}`));
  }
  return lines.join("\n").slice(0, 12000);
}
