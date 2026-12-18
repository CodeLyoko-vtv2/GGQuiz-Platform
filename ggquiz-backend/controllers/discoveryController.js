// Đại sảnh huyền thoại và tìm kiếm
const leaderboard = require("../services/leaderboardService");
const searchService = require("../services/searchService");
const events = require("../services/resourceEventService");
const resourceStats = require("../services/resourceStatsService");
const librarySaves = require("../services/librarySaveService");
const { sendError } = require("../services/httpError");

exports.players = async (req, res) => {
  try {
    return res.json(await leaderboard.players(req.user?.id, req.query.period));
  } catch (error) {
    return sendError(res, error, "Không thể tải bảng xếp hạng", "Leaderboard error");
  }
};

exports.playerWindow = async (req, res) => {
  try {
    return res.json(await leaderboard.playerWindow(req.query));
  } catch (error) {
    return sendError(res, error, "Không thể tải bảng xếp hạng", "Leaderboard window error");
  }
};

exports.searchPlayer = async (req, res) => {
  try {
    return res.json(await leaderboard.searchPlayer(req.query.username, req.query.period));
  } catch (error) {
    return sendError(res, error, "Không thể tìm trong bảng xếp hạng", "Leaderboard search error");
  }
};

exports.resources = async (req, res) => {
  try {
    return res.json(await leaderboard.resources(req.user?.id, req.query.period));
  } catch (error) {
    return sendError(res, error, "Không thể tải học liệu nổi bật", "Popular resources error");
  }
};

exports.stats = async (req, res) => {
  try {
    return res.json(await resourceStats.forViewer(req.query, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải số liệu học liệu", "Resource stats error");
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

/** Lượt xem sách, kệ sách, hành trang (mỗi người, mỗi ngày một lần). */
exports.trackView = (type) => async (req, res) => {
  try {
    await events.record(req.user.id, "view", type, req.params.id);
    return res.status(204).end();
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận lượt xem", "Track view error");
  }
};

exports.toggleLibrarySave = (type) => async (req, res) => {
  try {
    return res.json(await librarySaves.toggle(req.user.id, type, req.params.id));
  } catch (error) {
    return sendError(res, error, "Không thể lưu", "Toggle library save error");
  }
};
