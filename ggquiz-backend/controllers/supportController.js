const support = require("../services/supportService");
const { evidencePath } = require("../services/evidenceStore");
const { sendError } = require("../services/httpError");

const handle = (fallback, label, work) => async (req, res) => {
  try {
    await work(req, res);
  } catch (error) {
    sendError(res, error, fallback, label);
  }
};

module.exports = {
  suggestUsers: handle("Không tìm được người dùng", "Suggest users error", async (req, res) => {
    res.json({ users: await support.suggestUsers(req.user.id, req.query.q) });
  }),
  createReport: handle("Không gửi được báo cáo", "Create report error", async (req, res) => {
    await support.createReport(req.user.id, req.body, req.files);
    res.status(201).json({ message: "Đã gửi báo cáo" });
  }),
  createFeedback: handle("Không gửi được phản hồi", "Create feedback error", async (req, res) => {
    await support.createFeedback(req.user.id, req.body, req.files);
    res.status(201).json({ message: "Cảm ơn bạn đã gửi phản hồi" });
  }),
  listReports: handle("Không thể tải báo cáo", "Admin list reports error", async (req, res) => {
    res.json(await support.listReports(req.query));
  }),
  updateReport: handle("Không thể xử lý báo cáo", "Admin update report error", async (req, res) => {
    res.json({ report: await support.updateReport(req.params.id, req.body, req.admin.id) });
  }),
  listFeedback: handle("Không thể tải phản hồi", "Admin list feedback error", async (req, res) => {
    res.json(await support.listFeedback(req.query));
  }),
  updateFeedback: handle("Không thể cập nhật phản hồi", "Admin update feedback error", async (req, res) => {
    res.json({ feedback: await support.updateFeedback(req.params.id, req.body) });
  }),
  getEvidence: handle("Không thể tải ảnh", "Admin evidence error", async (req, res) => {
    const file = await evidencePath(req.params.name);
    res.set({ "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" });
    res.sendFile(file);
  }),
};
