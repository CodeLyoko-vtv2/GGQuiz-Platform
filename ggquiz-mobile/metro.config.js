// Metro đọc thêm hai thư mục nằm NGOÀI ggquiz-mobile:
//  - ../shared               luật thuần dùng chung (hạng, XP, chấm điểm...)
//  - ../ggquiz-web/src       từ điển dịch và các module domain thuần (không import ../i18n hay DOM)
// Chỉ import những tệp thuần: mọi tệp trong hai thư mục này không được kéo theo React DOM hay trình duyệt.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../shared");
const webSrc = path.resolve(__dirname, "../ggquiz-web/src");

config.watchFolders = [...(config.watchFolders || []), shared, webSrc];
// Tệp ngoài dự án phải tìm thư viện trong node_modules của ggquiz-mobile
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;
