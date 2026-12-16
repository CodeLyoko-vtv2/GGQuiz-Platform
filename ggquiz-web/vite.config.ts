import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // ../shared/uiStyles.js (danh sách phong cách dùng chung với ggquiz-admin) nằm ngoài thư mục dự án
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), "../shared"] },
  },
});
