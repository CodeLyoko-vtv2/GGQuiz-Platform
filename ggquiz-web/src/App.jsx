import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import toast from "react-hot-toast";
import MainLayout from "./components/layout/MainLayout";
import { clearAuthSession, isTokenValid, saveAuthSession } from "./api/client";
import CreateSet from "./pages/CreateSet";
import EditSet from "./pages/EditSet";
import Home from "./pages/Home";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import FolderDetail from "./pages/FolderDetail";
import Inventory from "./pages/Inventory";
import ProfilePage from "./pages/ProfilePage";
import QuizMode from "./pages/QuizMode";
import Register from "./pages/Register";
import SearchResults from "./pages/SearchResults";
import StudySetDetail from "./pages/StudySetDetail";
import OwnProfileRedirect from "./pages/OwnProfileRedirect";
import RewardHost from "./components/rewards/RewardHost";
import AchievementHost from "./components/achievements/AchievementHost";
import Achievements from "./pages/Achievements";
import VerifyEmail from "./pages/VerifyEmail";
import ExamList from "./pages/exams/ExamList";
import CreateExam from "./pages/exams/CreateExam";
import ExamDetail from "./pages/exams/ExamDetail";
import EditExam from "./pages/exams/EditExam";
import ExamTaking from "./pages/exams/ExamTaking";
import LiveExamHost from "./pages/exams/LiveExamHost";
import JoinRoom from "./pages/exams/JoinRoom";
import LiveExamTaking from "./pages/exams/LiveExamTaking";
import ExamGradingPage from "./pages/exams/ExamGradingPage";
import ExamResultsPage from "./pages/exams/ExamResultsPage";
import LegacyExamRedirect from "./pages/exams/LegacyExamRedirect";
import GradingSheet from "./pages/grading/GradingSheet";
import StudyPlanner from "./pages/StudyPlanner";
import CalendarSettings from "./pages/CalendarSettings";
import FlashcardDashboard from "./pages/FlashcardDashboard";
import Shop from "./pages/Shop";
import { startBgm } from "./utils/bgm";
import { UserSettingsProvider } from "./context/UserSettingsContext";
import ProfileHost from "./components/profile/ProfileHost";
import CurriculumLibrary from "./pages/curriculum/CurriculumLibrary";
import SavedLibrary from "./pages/curriculum/SavedLibrary";
import BookshelfView from "./pages/curriculum/BookshelfView";
import TextbookOverview from "./pages/curriculum/TextbookOverview";
import BookWorkspace from "./pages/curriculum/BookWorkspace";
import UiSoundEffects from "./components/common/UiSoundEffects";
import { t, useLocale } from "./i18n";

function isAuthenticated() {
  const token = localStorage.getItem("token");
  if (!token) return false;
  if (!isTokenValid(token)) {
    clearAuthSession();
    return false;
  }
  return true;
}

function decodeJwtPayload(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function AuthTokenHandler() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    // Dọn token hết hạn còn sót trong localStorage
    const existing = localStorage.getItem("token");
    if (existing && !isTokenValid(existing)) {
      clearAuthSession();
    }

    const authToken = searchParams.get("auth_token");
    if (!authToken) return;

    const payload = decodeJwtPayload(authToken);
    saveAuthSession({
      token: authToken,
      user: {
        id: payload?.userId,
        email: payload?.email,
        role: payload?.role || "STUDENT",
        displayName: payload?.displayName || "Người dùng",
        username: payload?.username || "",
      },
    });

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("auth_token");
    setSearchParams(nextParams, { replace: true });
    toast.success(t("Email đã xác nhận! Chào mừng bạn đến GGQuiz."));
    navigate("/", { replace: true });
    window.location.replace("/");
  }, [searchParams, setSearchParams, navigate]);

  return null;
}

function RootRoute() {
  if (!isAuthenticated()) {
    return <Landing />;
  }

  return (
    <MainLayout>
      <Home />
    </MainLayout>
  );
}

function GuestOnlyRoute({ children }) {
  if (isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// keepPath: trang hay được gửi liên kết cho người khác, khách đăng nhập xong thì quay lại đúng trang đó
function ProtectedRoute({ keepPath = false }) {
  const { pathname, search } = useLocation();

  if (!isAuthenticated()) {
    const to = keepPath ? `/login?next=${encodeURIComponent(pathname + search)}` : "/";
    return <Navigate to={to} replace />;
  }

  return <Outlet />;
}

/** Đường dẫn cũ: chuyển sang địa chỉ mới và giữ nguyên tham số (?create=1). */
function MovedRoute({ to }) {
  const { search } = useLocation();
  return <Navigate to={to + search} replace />;
}

function App() {
  // Đổi ngôn ngữ thì vẽ lại cả cây (không dựng lại), nên mọi t() lấy bản dịch mới
  useLocale();
  useEffect(startBgm, []);

  return (
    <BrowserRouter>
      <UserSettingsProvider>
      <ProfileHost />
      <RewardHost />
      <AchievementHost />
      <Toaster
        position="top-right"
        containerStyle={{ top: 68 }}
        toastOptions={{
          duration: 3500,
          className: "gg-menu",
          style: {
            background: "var(--gg-panel)",
            color: "var(--gg-text)",
            borderRadius: "var(--gg-radius)",
          },
          success: { iconTheme: { primary: "var(--gg-accent)", secondary: "var(--gg-on-accent)" } },
          error: { iconTheme: { primary: "var(--gg-danger-text)", secondary: "var(--gg-panel)" } },
        }}
      />
      <AuthTokenHandler />
      <UiSoundEffects />
      <Routes>
        <Route path="/" element={<RootRoute />} />
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <Login />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <Register />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/verify-email"
          element={
            <GuestOnlyRoute>
              <VerifyEmail />
            </GuestOnlyRoute>
          }
        />

        <Route element={<MainLayout />}>
          <Route path="/set/:id" element={<StudySetDetail />} />
          <Route path="/set/:id/quiz" element={<QuizMode />} />
          {/* Hồ sơ người dùng: công khai để bấm từ tên tác giả của học phần */}
          <Route path="/u/:username" element={<ProfilePage />} />
          <Route path="/u/:username/achievements" element={<Achievements />} />
          {/* Liên kết cũ theo id: chuyển sang /u/:username */}
          <Route path="/user/:id" element={<ProfilePage />} />
          {/* Thư mục công khai / chỉ có liên kết xem được khi chưa đăng nhập; quyền do máy chủ kiểm tra */}
          <Route path="/folder/:id" element={<FolderDetail />} />
        </Route>

        <Route element={<ProtectedRoute keepPath />}>
          <Route element={<MainLayout />}>
            <Route path="/exams/:id" element={<ExamDetail />} />
            {/* Liên kết mời vào phòng thi */}
            <Route path="/join/:code" element={<JoinRoom />} />
            {/* Chấm thi và kết quả chỉ xem trong phạm vi một đề */}
            <Route path="/exams/:id/grading/:sessionId?" element={<ExamGradingPage />} />
            <Route path="/exams/:id/results/:sessionId?" element={<ExamResultsPage />} />
            {/* Trang gộp cũ đã bỏ; liên kết cũ có mã đợt thi thì chuyển về đúng đề */}
            <Route path="/grading" element={<Navigate to="/practice-tests" replace />} />
            <Route path="/grading/:sessionId" element={<LegacyExamRedirect section="grading" />} />
            <Route path="/exam-results" element={<Navigate to="/practice-tests" replace />} />
            <Route path="/exam-results/:sessionId" element={<LegacyExamRedirect section="results" />} />
          </Route>
          {/* Phiếu chấm dùng cả màn hình */}
          <Route path="/exams/:id/grading/:sessionId/:participantId" element={<GradingSheet />} />
          <Route
            path="/grading/:sessionId/:participantId"
            element={<LegacyExamRedirect section="grading" />}
          />
        </Route>

        {/* Giáo trình: liên kết tới một bài hay được gửi cho cả lớp nên giữ lại địa chỉ khi đăng nhập */}
        <Route element={<ProtectedRoute keepPath />}>
          <Route element={<MainLayout />}>
            <Route path="/curriculum" element={<CurriculumLibrary />} />
            <Route path="/curriculum/saved" element={<SavedLibrary />} />
            <Route path="/curriculum/shelves/:shelfId" element={<BookshelfView />} />
            <Route path="/curriculum/:id" element={<TextbookOverview />} />
          </Route>
          {/* Không gian học dùng cả màn hình */}
          <Route path="/curriculum/:id/read" element={<BookWorkspace />} />
          <Route path="/curriculum/:id/unit/:unitId" element={<BookWorkspace />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/create-set" element={<CreateSet />} />
            <Route path="/edit-set/:id" element={<EditSet />} />
            <Route path="/inventory" element={<Inventory />} />
            {/* Kho cá nhân từng nằm ở /library */}
            <Route path="/library" element={<MovedRoute to="/inventory" />} />
            <Route path="/profile" element={<OwnProfileRedirect />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/hall-of-legends" element={<Navigate to="/" replace />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/flashcards" element={<FlashcardDashboard />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/practice-tests" element={<ExamList />} />
            <Route path="/exams" element={<Navigate to="/practice-tests" replace />} />
            <Route path="/exams/create" element={<CreateExam />} />
            <Route path="/exams/:id/edit" element={<EditExam />} />
            <Route path="/live/:id" element={<LiveExamHost />} />
            <Route path="/live/:id/feedback" element={<LegacyExamRedirect section="results" />} />
            <Route path="/schedule" element={<StudyPlanner />} />
            <Route path="/schedule/settings" element={<CalendarSettings />} />
            <Route path="/dictionary" element={<Navigate to="/" replace />} />
            <Route path="/ai-generator" element={<Navigate to="/" replace />} />
            <Route
              path="/create-folder"
              element={<Navigate to="/inventory?create=1" replace />}
            />
            {/* Mục Lời giải và trình đọc cũ đã gộp vào Giáo trình */}
            <Route path="/textbooks/*" element={<Navigate to="/curriculum" replace />} />
            <Route path="/explanations/*" element={<Navigate to="/curriculum" replace />} />
            <Route path="/solutions" element={<Navigate to="/curriculum" replace />} />
            <Route path="/ai" element={<Navigate to="/ai-generator" replace />} />
          </Route>

          {/* Phòng thi full-bleed — không sidebar/topbar */}
          <Route path="/exams/:id/take" element={<ExamTaking />} />
          <Route path="/live/:id/take" element={<LiveExamTaking />} />
          <Route
            path="/live/:id/grade/:participantId"
            element={<LegacyExamRedirect section="grading" />}
          />
        </Route>
        {/* Liên kết cũ hoặc gõ sai địa chỉ: về trang chủ thay vì màn hình trắng */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </UserSettingsProvider>
    </BrowserRouter>
  );
}

export default App;
