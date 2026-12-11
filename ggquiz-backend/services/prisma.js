const { PrismaClient } = require("@prisma/client");

// Một kết nối dùng chung cho tầng service (Node lưu cache module nên chỉ tạo một lần)
module.exports = new PrismaClient();
