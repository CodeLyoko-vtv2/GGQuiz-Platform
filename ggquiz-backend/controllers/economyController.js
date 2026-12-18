const economy = require("../services/economyService");
const topUps = require("../services/topUpService");
const { sendError } = require("../services/httpError");

const handle = (label, action) => async (req, res) => {
  try {
    return res.json(await action(req));
  } catch (error) {
    return sendError(res, error, "Không thực hiện được thao tác", label);
  }
};

exports.overview = handle("Economy overview error", (req) => economy.overview(req.user.id));
exports.buy = handle("Shop buy error", (req) => economy.buy(req.user.id, req.body));
exports.unlock = handle("Shop unlock error", (req) => economy.unlock(req.user.id, req.body));
exports.equipCosmetic = handle("Equip cosmetic error", (req) => economy.equipCosmetic(req.user.id, req.body));
exports.checkIn = handle("Check-in error", (req) => economy.checkIn(req.user.id));
exports.openChest = handle("Open chest error", (req) => economy.openChest(req.user.id, req.params.id));
exports.startIncubation = handle("Start incubation error", (req) => economy.startIncubation(req.user.id, req.body));
exports.care = handle("Egg care error", (req) => economy.care(req.user.id, req.params.id));
exports.hatch = handle("Hatch error", (req) => economy.hatch(req.user.id, req.params.id));
exports.discard = handle("Discard egg error", (req) => economy.discard(req.user.id, req.params.id));
exports.gameAccess = handle("Game access error", (req) => economy.gameAccess(req.user.id, req.params.feature));
exports.adDecision = handle("Ad decision error", (req) => economy.adDecision(req.user?.id, req.query.placement));
// Lịch sử yêu cầu chuyển khoản thủ công (luồng cũ); nạp mới đi qua /api/payments
exports.myTopUps = handle("Top-up list error", (req) => topUps.listMine(req.user.id));

// Chỉ gắn ở routes/adminRoutes.js (đã kiểm tra quyền ADMIN, người duyệt nằm ở req.admin)
exports.listTopUps = handle("Admin top-up list error", (req) => topUps.list(req.query));
exports.approveTopUp = handle("Approve top-up error", (req) =>
  topUps.review(req.admin.id, req.params.id, true, req.body?.note)
);
exports.rejectTopUp = handle("Reject top-up error", (req) =>
  topUps.review(req.admin.id, req.params.id, false, req.body?.note)
);
exports.gift = handle("Admin gift error", (req) => topUps.gift(req.admin.id, req.params.id, req.body));
exports.listPayments = handle("Admin payment list error", (req) => require("../services/paymentService").list(req.query));
