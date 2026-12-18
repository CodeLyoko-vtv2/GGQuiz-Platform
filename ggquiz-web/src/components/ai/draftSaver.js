// Lưu bản nháp do Siêu thú hộ mệnh soạn vào tài khoản (luôn ở chế độ riêng tư): bộ thẻ (kèm ảnh tự chọn),
// bí kíp (kèm âm thanh bài nghe) và hành trang thám hiểm (tạo hành trang, soạn các học liệu mới rồi trang bị
// từng chặng theo đúng thứ tự dễ → khó). Mỗi loại một hàm, AiAssistantShell chỉ gọi saveDraftContent.
import api from "../../api/client";
import { autoPickImages } from "../../services/imageSearch/autoPick";
import { t } from "../../i18n";
import { attachListeningAudio } from "./listeningAudio";

export const DRAFT_PATHS = {
  studyset: { api: "/studysets", page: (id) => `/set/${id}` },
  exam: { api: "/exams", page: (id) => `/exams/${id}` },
  folder: { api: "/folders", page: (id) => `/folder/${id}` },
};

async function saveStudySet(content, { onStep } = {}) {
  onStep?.(t("Đang chọn ảnh minh họa cho từng thẻ..."));
  const { cards } = await autoPickImages(content.cards || []);
  const { data } = await api.post("/studysets", { ...content, cards, visibility: "private" });
  return data.studySet.id;
}

async function saveExam(content) {
  // Câu nghe cần tạo âm thanh trước; không tạo được thì không lưu đề thiếu tiếng
  const questions = await attachListeningAudio(content.questions);
  const { data } = await api.post("/exams", { ...content, questions, visibility: "private" });
  return data.exam.id;
}

/** Một chặng của bản nháp hành trang thành dữ liệu trang bị; học liệu mới thì soạn và lưu trước. */
async function stageInput(stage, created, options) {
  if (stage.newDeck) return { itemType: "STUDY_SET", refId: await saveStudySet(stage.newDeck, options) };
  if (stage.newExam) return { itemType: "EXAM", refId: await saveExam(stage.newExam) };
  if (stage.type === "deck") return { itemType: "STUDY_SET", refId: stage.ref.id };
  if (stage.type === "exam") return { itemType: "EXAM", refId: stage.ref.id };
  if (stage.type === "book") {
    return { itemType: "TEXTBOOK", refId: stage.ref.id, pageFrom: stage.pageFrom ?? null, pageTo: stage.pageTo ?? null };
  }
  if (stage.type === "game") {
    const refId = stage.deck?.id ?? created[stage.deck?.stage];
    if (!refId) throw new Error(t("Chặng trò chơi thiếu bộ thẻ"));
    return { itemType: "SET_GAME", refId, gameId: stage.game };
  }
  throw new Error(t("Chặng không hợp lệ"));
}

/**
 * Hành trang: tạo trước rồi trang bị từng chặng. Chặng nào lỗi (học liệu vừa bị xóa...) thì bỏ qua và báo lại
 * trong `skipped`, các chặng khác vẫn được lưu.
 */
async function saveFolder(draft, options = {}) {
  const { data } = await api.post("/folders", {
    name: draft.name,
    description: draft.description || "",
    backpack: draft.backpack || "",
    visibility: "private",
  });
  const folderId = data.folder.id;
  const created = {};
  const skipped = [];
  for (const [index, stage] of draft.stages.entries()) {
    options.onStep?.(t("Đang trang bị chặng {current}/{total}...", { current: index + 1, total: draft.stages.length }));
    try {
      const input = await stageInput(stage, created, options);
      created[index] = input.refId;
      await api.post(`/folders/${folderId}/items`, input);
    } catch (error) {
      skipped.push({ index, error });
    }
  }
  return { id: folderId, skipped };
}

/**
 * Lưu bản nháp; trả về { id, page, skipped }. `onStep(text)` báo bước đang làm (chọn ảnh, trang bị chặng...).
 */
export async function saveDraftContent(draft, { onStep } = {}) {
  const { type, savedId: _oldId, ...content } = draft;
  const paths = DRAFT_PATHS[type];
  if (type === "folder") {
    const { id, skipped } = await saveFolder(content, { onStep });
    return { id, page: paths.page(id), skipped };
  }
  const id = type === "exam" ? await saveExam(content) : await saveStudySet(content, { onStep });
  return { id, page: paths.page(id), skipped: [] };
}
