// Đại sảnh huyền thoại và tìm kiếm
const leaderboard = require("../services/leaderboardService");
const searchService = require("../services/searchService");
const events = require("../services/resourceEventService");
const { sendError } = require("../services/httpError");

exports.players = async (req, res) => {
  try {
    return res.json(await leaderboard.players(req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải bảng xếp hạng", "Leaderboard error");
  }
};

exports.resources = async (req, res) => {
  try {
    return res.json(await leaderboard.resources(req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải học liệu nổi bật", "Popular resources error");
  }
};

exports.search = async (req, res) => {
  try {
    return res.json(await searchService.search(req.query.q, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tìm kiếm", "Search error");
  }
};

exports.setIdsByTerm = async (req, res) => {
  try {
    return res.json(await searchService.setIdsByTerm(req.query.q, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tìm theo thuật ngữ", "Term search error");
  }
};

exports.trackShare = async (req, res) => {
  try {
    await events.record(req.user.id, "share", String(req.body?.type || ""), req.body?.id);
    return res.status(204).end();
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận lượt chia sẻ", "Track share error");
  }
};

exports.trackBookView = async (req, res) => {
  try {
    await events.record(req.user.id, "view", "textbook", req.params.id);
    return res.status(204).end();
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận lượt xem", "Track book view error");
  }
};
