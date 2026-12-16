import { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Breadcrumb, Layout, Menu } from "antd";
import {
  AlertOutlined,
  BookOutlined,
  DashboardOutlined,
  HistoryOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import GGQuizLogo from "../components/brand/GGQuizLogo";
import QuickControls from "../components/QuickControls";
import AccountMenu from "../components/AccountMenu";
import AdminGuide from "../components/AdminGuide";

const { Header, Sider, Content } = Layout;

// adminOnly: khớp các route chỉ dành cho ADMIN ở backend (routes/adminRoutes.js)
const ITEMS = [
  { key: "/", icon: <DashboardOutlined />, label: "Tổng quan" },
  { key: "/curriculum", icon: <BookOutlined />, label: "Hầm ngục cổ ngữ & Sách" },
  { key: "/users", icon: <TeamOutlined />, label: "Người dùng", adminOnly: true },
  { key: "/admins", icon: <SafetyCertificateOutlined />, label: "Quản trị viên", adminOnly: true },
  { key: "/top-ups", icon: <WalletOutlined />, label: "Nạp GGCoin", adminOnly: true },
  { key: "/reports", icon: <AlertOutlined />, label: "Báo cáo", adminOnly: true },
  { key: "/activity", icon: <HistoryOutlined />, label: "Nhật ký hoạt động" },
];

// Trang không nằm trên thanh bên nhưng vẫn cần tiêu đề
const EXTRA_TITLES = { "/profile": "Hồ sơ của tôi" };
const TITLES = {
  "/": "Tổng quan",
  "/curriculum": "Hầm ngục cổ ngữ & Sách",
  "/users": "Quản lý người dùng",
  "/admins": "Quản trị viên",
  "/top-ups": "Nạp GGCoin",
  "/reports": "Báo cáo & phản hồi",
  "/activity": "Nhật ký hoạt động",
  ...EXTRA_TITLES,
};

const sectionOf = (pathname) =>
  Object.keys(TITLES)
    .sort((a, b) => b.length - a.length)
    .find((key) => (key === "/" ? pathname === "/" : pathname.startsWith(key))) || "/";

export default function AdminLayout() {
  const { isAdmin } = useAuth();
  // Thanh bên thu gọn (màn hình hẹp) chỉ còn chỗ cho biểu trưng
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const section = sectionOf(location.pathname);
  const title = TITLES[section] || "Trang";

  useEffect(() => {
    document.title = `${title} · GGQuiz Admin`;
  }, [title]);

  const menuItems = useMemo(
    () =>
      ITEMS.filter((item) => isAdmin || !item.adminOnly).map(({ adminOnly: _adminOnly, ...item }) => ({
        ...item,
        label: <Link to={item.key}>{item.label}</Link>,
      })),
    [isAdmin]
  );

  return (
    <Layout className="admin-layout">
      <Sider className="admin-sider" width={244} breakpoint="sm" collapsedWidth={72} onCollapse={setCollapsed}>
        <Link to="/" className="admin-logo" aria-label="GGQuiz Admin - Tổng quan">
          <GGQuizLogo size={34} title="GGQuiz" />
          {collapsed ? null : (
            <span>
              GGQuiz <em>Admin</em>
            </span>
          )}
        </Link>
        <Menu
          mode="inline"
          selectedKeys={[section]}
          items={menuItems}
          style={{ background: "transparent", borderInlineEnd: 0 }}
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <Breadcrumb
            items={[
              { title: <Link to="/">Quản trị</Link> },
              { title: EXTRA_TITLES[section] ? <><UserOutlined /> {title}</> : title },
            ]}
          />
          <div className="admin-header-actions">
            <AdminGuide />
            <QuickControls />
            <AccountMenu />
          </div>
        </Header>
        <Content className="admin-content">
          {/* Khóa theo đường dẫn để mỗi lần đổi trang chạy lại hiệu ứng hiện dần */}
          <div key={location.pathname} className="admin-page">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
