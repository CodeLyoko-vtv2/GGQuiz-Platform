const notificationService = require("../services/notificationService");

async function listNotifications(req, res) {
  try {
    return res.json({ notifications: await notificationService.listForUser(req.user.id) });
  } catch (error) {
    console.error("List notifications error:", error);
    return res.status(500).json({ message: "Không thể tải thông báo" });
  }
}

async function markNotificationRead(req, res) {
  try {
    const notification = await notificationService.markRead(req.user.id, Number(req.params.id));
    if (!notification) return res.status(404).json({ message: "Không tìm thấy thông báo" });
    return res.json({ notification });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return res.status(500).json({ message: "Không thể cập nhật thông báo" });
  }
}

async function markAllNotificationsRead(req, res) {
  try {
    await notificationService.markAllRead(req.user.id);
    return res.json({ message: "Đã đánh dấu đã đọc" });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return res.status(500).json({ message: "Không thể cập nhật thông báo" });
  }
}

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
