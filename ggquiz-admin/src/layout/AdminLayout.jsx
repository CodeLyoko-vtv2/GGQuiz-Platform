import { useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Avatar, Breadcrumb, Dropdown, Layout, Menu } from "antd";
import {
  AlertOutlined,
  BookOutlined,
  CrownOutlined,
  DashboardOutlined,
  LogoutOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import UserIdentityBadge from "../components/UserIdentityBadge";
import GGQuizLogo from "../components/brand/GGQuizLogo";
import ThemeSwitcher from "../components/ThemeSwitcher";

const { Header, Sider, Content } = Layout;

const ITEMS = [
  { key: "/", icon: <DashboardOutlined />, label: "Tổng quan" },
  { key: "/curriculum", icon: <BookOutlined />, label: "Ngục cổ ngữ & Sách điện tử" },
  { key: "/users", icon: <TeamOutlined />, label: "Người dùng" },
  { key: "/upgrades", icon: <CrownOutlined />, label: "Quản lý Nâng cấp" },
  { key: "/reports", icon: <AlertOutlined />, label: "Báo cáo" },
];

const TITLES = {
  "/": "Tổng quan",
  "/curriculum": "Ngục cổ ngữ & Sách điện tử",
  "/users": "Quản lý người dùng",
  "/upgrades": "Quản lý Nâng cấp",
  "/reports": "Báo cáo & vi phạm",
};

export default function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
  // Thanh bên thu gọn (màn hình hẹp) chỉ còn chỗ cho biểu trưng
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const selected = ITEMS.find((item) =>
    item.key === "/" ? location.pathname === "/" : location.pathname.startsWith(item.key)
  )?.key || "/";

  const menuItems = useMemo(
    () =>
      ITEMS.filter((item) => isAdmin || !["/users", "/upgrades", "/reports"].includes(item.key)).map((item) => ({
        ...item,
        label: <Link to={item.key}>{item.label}</Link>,
      })),
    [isAdmin]
  );

  return (
    <Layout className="admin-layout">
      <Sider className="admin-sider" width={244} breakpoint="sm" collapsedWidth={72} onCollapse={setCollapsed}>
        <div className="admin-logo">
          <GGQuizLogo size={34} title="GGQuiz" />
          {collapsed ? null : (
            <span>
              GGQuiz <em>Admin</em>
            </span>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selected]}
          items={menuItems}
          style={{ background: "transparent", borderInlineEnd: 0 }}
        />
      </Sider>
      <Layout>
        <Header className="admin-header">
          <Breadcrumb
            items={[
              { title: "Quản trị" },
              { title: TITLES[selected] || "Trang" },
            ]}
          />
          <div className="admin-header-actions">
          <ThemeSwitcher />
          <Dropdown
            menu={{
              items: [
                {
                  key: "logout",
                  icon: <LogoutOutlined />,
                  label: "Đăng xuất",
                  onClick: () => {
                    logout();
                    navigate("/login");
                  },
                },
              ],
            }}
          >
            <div className="admin-user">
              <Avatar src={user?.avatar || undefined} icon={<UserOutlined />} />
              <div className="admin-user-meta">
                <UserIdentityBadge user={user} fallback="Admin" />
                <div className="admin-user-role">{user?.role}</div>
              </div>
            </div>
          </Dropdown>
          </div>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
