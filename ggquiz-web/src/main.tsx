import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { getStoredUser } from "./api/client";
import { setLocale } from "./i18n";
import { readAppearance } from "./utils/appearancePrefs";
import { applyUiStyle, readUiStyle } from "./utils/uiStylePrefs";

applyUiStyle(readUiStyle());

const render = () =>
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );

// Nạp từ điển trước lần vẽ đầu để không nhấp nháy tiếng Việt; tải lỗi thì vẫn vẽ bằng tiếng Việt
setLocale(readAppearance().language || getStoredUser()?.language).finally(render);
