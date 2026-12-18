// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", ".expo/*", "scripts/*"] },
  {
    rules: {
      // Tải dữ liệu khi vào màn hình / đổi bộ lọc là mẫu hợp lệ (useRemote, tìm kiếm có trì hoãn):
      // chỉ cảnh báo, giống mức cảnh báo ở ggquiz-web.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]);
