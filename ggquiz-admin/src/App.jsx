import { Navigate, Route, Routes } from "react-router-dom";
import { Spin } from "antd";
import { useAuth } from "./auth/AuthContext";
import AdminLayout from "./layout/AdminLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import TextbooksPage from "./pages/TextbooksPage";
import TextbookEditorPage from "./pages/TextbookEditorPage";
import UsersPage from "./pages/UsersPage";
import UpgradeRequestsPage from "./pages/UpgradeRequestsPage";
import ReportsPage from "./pages/ReportsPage";

function Protected({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#121216" }}>
        <Spin size="large" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <AdminLayout />
          </Protected>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="curriculum" element={<TextbooksPage />} />
        <Route path="curriculum/:id" element={<TextbookEditorPage />} />
        <Route
          path="users"
          element={
            <Protected adminOnly>
              <UsersPage />
            </Protected>
          }
        />
        <Route
          path="upgrades"
          element={
            <Protected adminOnly>
              <UpgradeRequestsPage />
            </Protected>
          }
        />
        <Route
          path="reports"
          element={
            <Protected adminOnly>
              <ReportsPage />
            </Protected>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
