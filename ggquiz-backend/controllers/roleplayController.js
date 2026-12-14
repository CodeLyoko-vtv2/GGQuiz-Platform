const roleplay = require("../services/roleplayService");
const { sendError } = require("../services/httpError");

const handle = (label, action) => async (req, res) => {
  try {
    return res.json(await action(req));
  } catch (error) {
    return sendError(res, error, "Không thực hiện được cuộc hội thoại", label);
  }
};

exports.setup = handle("Roleplay setup error", (req) => roleplay.setup(req.user.id, req.query));
exports.start = handle("Roleplay start error", (req) => roleplay.start(req.user.id, req.body));
exports.reply = handle("Roleplay turn error", (req) => roleplay.reply(req.user.id, req.params.id, req.body));
exports.ask = handle("Roleplay question error", (req) => roleplay.ask(req.user.id, req.params.id, req.body));
exports.finish = handle("Roleplay finish error", (req) => roleplay.finish(req.user.id, req.params.id, req.timeZone));
exports.saveDeck = handle("Roleplay deck error", (req) => roleplay.saveDeck(req.user.id, req.params.id, req.body));
