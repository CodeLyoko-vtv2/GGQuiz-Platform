import { Suspense, lazy, useEffect } from "react";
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
import RewardHost from "./components/rewards/RewardHost";
import AchievementHost from "./components/achievements/AchievementHost";
import { startBgm } from "./utils/bgm";
import { UserSettingsProvider } from "./context/UserSettingsContext";
import ProfileHost from "./components/profile/ProfileHost";
import UiSoundEffects from "./components/common/UiSoundEffects";
import { t, useLocale } from "./i18n";
import AdHost from "./ads/AdHost";
import ActiveRoomHost from "./components/exams/activeRoom/ActiveRoomHost";
import ProctorSessionMonitor from "./components/exams/ProctorSessionMonitor";
import AdConsentBanner from "./ads/AdConsentBanner";
import ThematicLoader from "./components/common/ThematicLoader";
import AppErrorBoundary from "./components/common/AppErrorBoundary";
import RouteMeta from "./components/common/RouteMeta";

// Mỗi trang là một gói tải riêng (React.lazy): lần đầu chỉ tải khung và trang đang mở
const CreateSet = lazy(() => import("./pages/CreateSet"));
const EditSet = lazy(() => import("./pages/EditSet"));
const Home = lazy(() => import("./pages/Home"));
const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const FolderDetail = lazy(() => import("./pages/FolderDetail"));
const Inventory = lazy(() => import("./pages/Inventory"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const QuizMode = lazy(() => import("./pages/QuizMode"));
const Register = lazy(() => import("./pages/Register"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const StudySetDetail = lazy(() => import("./pages/StudySetDetail"));
const OwnProfileRedirect = lazy(() => import("./pages/OwnProfileRedirect"));
const Achievements = lazy(() => import("./pages/Achievements"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const ExamList = lazy(() => import("./pages/exams/ExamList"));
const CreateExam = lazy(() => import("./pages/exams/CreateExam"));
const ExamDetail = lazy(() => import("./pages/exams/ExamDetail"));
const EditExam = lazy(() => import("./pages/exams/EditExam"));
const ExamTaking = lazy(() => import("./pages/exams/ExamTaking"));
const LiveExamHost = lazy(() => import("./pages/exams/LiveExamHost"));
const JoinRoom = lazy(() => import("./pages/exams/JoinRoom"));
const LiveExamTaking = lazy(() => import("./pages/exams/LiveExamTaking"));
const ExamGradingPage = lazy(() => import("./pages/exams/ExamGradingPage"));
const ExamResultsPage = lazy(() => import("./pages/exams/ExamResultsPage"));
const LegacyExamRedirect = lazy(() => import("./pages/exams/LegacyExamRedirect"));
const GradingSheet = lazy(() => import("./pages/grading/GradingSheet"));
const StudyPlanner = lazy(() => import("./pages/StudyPlanner"));
const CalendarSettings = lazy(() => import("./pages/CalendarSettings"));
const FlashcardDashboard = lazy(() => import("./pages/FlashcardDashboard"));
const Shop = lazy(() => import("./pages/Shop"));
const CurriculumLibrary = lazy(() => import("./pages/curriculum/CurriculumLibrary"));
const BookshelfView = lazy(() => import("./pages/curriculum/BookshelfView"));
const TextbookOverview = lazy(() => import("./pages/curriculum/TextbookOverview"));
const BookWorkspace = lazy(() => import("./pages/curriculum/BookWorkspace"));
const TopUpCheckout = lazy(() => import("./pages/payments/TopUpCheckout"));
const TopUpResult = lazy(() => import("./pages/payments/TopUpResult"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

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
      <AdHost />
      <ActiveRoomHost />
      <ProctorSessionMonitor />
      <AdConsentBanner />
      <RouteMeta />
      <AppErrorBoundary>
      <Suspense fallback={<ThematicLoader size="page" />}>
      <Routes>
        <Route path="/" element={<RootRoute />} />
        {/* Trang giới thiệu cho cả người đã đăng nhập; trợ giúp và pháp lý công khai */}
        <Route path="/welcome" element={<Landing />} />
        <Route path="/help" element={<HelpCenter />} />
        <Route path="/legal" element={<Navigate to="/legal/terms" replace />} />
        <Route path="/legal/:doc" element={<LegalPage />} />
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
            <Route path="/curriculum/saved" element={<Navigate to="/curriculum" replace state={{ show: "saved" }} />} />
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
            {/* Nạp GGCoin: trang của cổng thử nghiệm và trang cổng đưa về sau khi thanh toán */}
            <Route path="/checkout/:orderCode" element={<TopUpCheckout />} />
            <Route path="/topup/result" element={<TopUpResult />} />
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
        {/* Liên kết cũ hoặc gõ sai địa chỉ: trang 404 có lối về */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </AppErrorBoundary>
      </UserSettingsProvider>
    </BrowserRouter>
  );
}

export default App;
