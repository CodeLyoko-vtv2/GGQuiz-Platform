const companions = require("../services/companionService");
const { sendError } = require("../services/httpError");

const handle = (label, action) => async (req, res) => {
  try {
    return res.json(await action(req));
  } catch (error) {
    return sendError(res, error, "Không thực hiện được thao tác với Siêu thú", label);
  }
};

exports.overview = handle("Companion overview error", (req) => companions.overview(req.user.id));
exports.buy = handle("Companion buy error", (req) => companions.buy(req.user.id, req.body?.species));
exports.activate = handle("Companion activate error", (req) => companions.activate(req.user.id, req.params.id));
exports.levelUp = handle("Companion level error", (req) =>
  companions.levelUp(req.user.id, req.params.id, Number(req.body?.times))
);
exports.starUp = handle("Companion star error", (req) => companions.starUp(req.user.id, req.params.id));
exports.overcharge = handle("Companion overcharge error", (req) =>
  companions.overcharge(req.user.id, req.params.id, req.body?.pack)
);
// Gattai: { slots: { head, rightArm, leftArm, rightLeg, leftLeg } } (hoặc ids theo đúng thứ tự đó)
exports.fuse = handle("Companion fuse error", (req) => companions.fuse(req.user.id, req.body?.slots ?? req.body?.ids));
exports.separate = handle("Companion separate error", (req) => companions.separate(req.user.id, req.params.id));
