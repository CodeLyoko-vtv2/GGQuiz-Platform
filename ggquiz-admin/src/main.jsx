import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { unstableSetRender } from "antd";
import { AuthProvider } from "./auth/AuthContext";
import ThemeRoot from "./theme/ThemeRoot";
import { applyTheme } from "./theme/prefs";
import App from "./App.jsx";
import "./index.css";

applyTheme();

// antd v5 trên React 19: thiếu đoạn này thì message, Modal.confirm dạng tĩnh không hiện gì
unstableSetRender((node, container) => {
  container.antdRoot ||= createRoot(container);
  const root = container.antdRoot;
  root.render(node);
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    root.unmount();
  };
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeRoot>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeRoot>
  </StrictMode>
);
