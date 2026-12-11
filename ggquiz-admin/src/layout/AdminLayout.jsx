import { useMemo } from "react";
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

const { Header, Sider, Content } = Layout;

const ITEMS = [
  { key: "/", icon: <DashboardOutlined />, label: "Tổng quan" },
  { key: "/curriculum", icon: <BookOutlined />, label: "Giáo trình" },
  { key: "/users", icon: <TeamOutlined />, label: "Người dùng" },
  { key: "/upgrades", icon: <CrownOutlined />, label: "Quản lý Nâng cấp" },
  { key: "/reports", icon: <AlertOutlined />, label: "Báo cáo" },
];

const TITLES = {
  "/": "Tổng quan",
  "/curriculum": "Quản lý giáo trình",
  "/users": "Quản lý người dùng",
  "/upgrades": "Quản lý Nâng cấp",
  "/reports": "Báo cáo & vi phạm",
};

export default function AdminLayout() {
  const { user, logout, isAdmin } = useAuth();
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
      <Sider className="admin-sider" width={236} breakpoint="sm" collapsedWidth={72}>
        <div className="admin-logo">
          <img src="/logo-icon.png" alt="" />
          GGQuiz <span>Admin</span>
        </div>
        <Menu
          theme="dark"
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
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
