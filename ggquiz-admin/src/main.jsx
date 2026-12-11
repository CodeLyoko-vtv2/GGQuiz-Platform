import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider, theme, unstableSetRender } from "antd";
import viVN from "antd/locale/vi_VN";
import { AuthProvider } from "./auth/AuthContext";
import App from "./App.jsx";
import "./index.css";

const ACCENT = "#8E97FD";
const BG = "#121216";
const PANEL = "#232329";
const TEXT = "#FFFFFF";
const MUTED = "#A1A1AA";

const appTheme = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: ACCENT,
    colorInfo: ACCENT,
    colorBgBase: BG,
    colorBgLayout: BG,
    colorBgContainer: PANEL,
    colorBgElevated: PANEL,
    colorBgSpotlight: PANEL,
    colorText: TEXT,
    colorTextHeading: TEXT,
    colorTextSecondary: MUTED,
    colorTextTertiary: MUTED,
    colorBorder: "rgba(142, 151, 253, 0.22)",
    colorBorderSecondary: "#232329",
    colorSplit: "rgba(142, 151, 253, 0.16)",
    borderRadius: 2,
    borderRadiusLG: 2,
    borderRadiusSM: 2,
    borderRadiusXS: 2,
    fontFamily: '"Inter", "Be Vietnam Pro", system-ui, sans-serif',
    controlOutline: "rgba(142, 151, 253, 0.28)",
    boxShadow: "none",
    boxShadowSecondary: "none",
  },
  components: {
    Layout: {
      siderBg: PANEL,
      headerBg: PANEL,
      bodyBg: BG,
      triggerBg: PANEL,
    },
    Menu: {
      darkItemBg: "transparent",
      darkSubMenuItemBg: "transparent",
      darkItemSelectedBg: "rgba(142, 151, 253, 0.16)",
      darkItemSelectedColor: ACCENT,
      darkItemColor: MUTED,
      darkItemHoverColor: TEXT,
      darkItemHoverBg: "rgba(142, 151, 253, 0.1)",
      itemBorderRadius: 2,
    },
    Table: {
      headerBg: "#1A1A20",
      headerColor: TEXT,
      rowHoverBg: "rgba(142, 151, 253, 0.1)",
      borderColor: PANEL,
      colorBgContainer: PANEL,
    },
    Card: {
      colorBgContainer: PANEL,
      headerBg: PANEL,
    },
    Button: {
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      borderRadius: 2,
    },
    Input: {
      activeBorderColor: ACCENT,
      hoverBorderColor: ACCENT,
    },
    Select: {
      optionSelectedBg: "rgba(142, 151, 253, 0.16)",
    },
    Modal: {
      contentBg: PANEL,
      headerBg: PANEL,
    },
  },
};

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

// Thông báo dạng tĩnh nằm ngoài cây React nên phải đưa giao diện tối vào riêng
ConfigProvider.config({
  holderRender: (children) => (
    <ConfigProvider locale={viVN} theme={appTheme}>
      {children}
    </ConfigProvider>
  ),
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ConfigProvider locale={viVN} theme={appTheme}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ConfigProvider>
  </StrictMode>
);
