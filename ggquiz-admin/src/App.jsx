import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import AdminLayout from "./layout/AdminLayout";
import LoginPage from "./pages/LoginPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import LibraryPage from "./pages/LibraryPage";
import TextbookEditorPage from "./pages/TextbookEditorPage";
import UsersPage from "./pages/UsersPage";
import AdminsPage from "./pages/AdminsPage";
import TopUpsPage from "./pages/TopUpsPage";
import ReportsPage from "./pages/ReportsPage";
import ProfilePage from "./pages/ProfilePage";
import ActivityPage from "./pages/ActivityPage";
import NotFoundPage from "./pages/NotFoundPage";
import ThematicLoader from "./components/loader/ThematicLoader";
import UiSoundEffects from "./components/common/UiSoundEffects";

/**
 * Cổng bảo vệ của khu vực quản trị: chưa đăng nhập thì về /login (nhớ trang định mở),
 * `adminOnly` thì thêm điều kiện vai trò ADMIN. Backend vẫn kiểm tra lại ở mọi API (adminMiddleware).
 */
function AdminProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--gg-bg)" }}>
        <ThematicLoader size="page" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

/** Trang cổng vào (đăng nhập, quên / đặt lại mật khẩu): đã đăng nhập thì vào thẳng bảng điều khiển. */
function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}

const adminOnly = (element) => <AdminProtectedRoute adminOnly>{element}</AdminProtectedRoute>;

export default function App() {
  return (
    <>
      <UiSoundEffects />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
        {/* Không có trang đăng ký: tài khoản Quản trị viên chỉ được tạo bởi Quản trị viên khác (trang Quản trị viên) */}
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route
          path="/"
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="curriculum" element={<LibraryPage />} />
          <Route path="curriculum/:id" element={<TextbookEditorPage />} />
          <Route path="users" element={adminOnly(<UsersPage />)} />
          <Route path="admins" element={adminOnly(<AdminsPage />)} />
          <Route path="top-ups" element={adminOnly(<TopUpsPage />)} />
          <Route path="reports" element={adminOnly(<ReportsPage />)} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}
