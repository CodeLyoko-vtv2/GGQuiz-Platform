// Kết quả một trận gửi cho thanh chặng hành trang (nếu trận được mở từ một chặng "Trò chơi kỹ năng").
// Máy chủ chỉ ghi chặng khi trận thắng đúng trò của chặng, đủ lâu và có câu đúng (domain/stageCompletion.js).
import { reportStageEvidence } from "../../utils/stageEvidence";

export function reportGameResult(setId, gameId, summary) {
  const won = Boolean(summary.won ?? summary.completed);
  reportStageEvidence({
    kind: "game",
    refId: Number(setId),
    game: {
      gameId,
      won,
      durationMs: summary.timeMs ?? 0,
      correct: summary.correct ?? summary.solved ?? summary.kills ?? 0,
      total: summary.total ?? 0,
    },
  });
}
