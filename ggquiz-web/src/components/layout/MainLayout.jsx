import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import AppFooter from "./AppFooter";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import LazyMount from "../common/LazyMount";
import ThematicLoader from "../common/ThematicLoader";
import CreateFolderModal from "../CreateFolderModal";
import { isTokenValid } from "../../api/client";
import AiAssistantShell, { AI_SIDEBAR_WIDTH } from "../ai/AiAssistantShell";
import AiErrorBoundary from "../ai/AiErrorBoundary";
import AiLauncher from "../ai/AiLauncher";
import RoleplayHost from "../roleplay/RoleplayHost";
import { closeRoleplay, openRoleplay } from "../roleplay/roleplayStore";
import TourHost from "../tour/TourHost";
import { FEATURES } from "../../domain/features";
import { PlannerNotificationsProvider } from "../../context/PlannerNotificationsContext";
import { CompanionProvider, useCompanions } from "../../context/CompanionContext";

// Hộp thoại nặng: chỉ tải mã khi được mở lần đầu
const TranslateModal = lazy(() => import("../TranslateModal"));
const CompanionHub = lazy(() => import("../companion/CompanionHub"));

function Shell({ children }) {
  const { hubOpen, openHub, closeHub } = useCompanions();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const navigate = useNavigate();
  const closeFolder = useCallback(() => setFolderOpen(false), []);

  // Khách đang xem trang công khai: đăng nhập rồi mở hộp thoại ở Hành trang thám hiểm
  const createFolder = () => {
    if (isTokenValid()) setFolderOpen(true);
    else navigate(`/login?next=${encodeURIComponent(`${FEATURES.inventory.path}?create=1`)}`);
  };

  // Hướng dẫn bắt đầu thì dẹp các khung đang che trang
  const closeOverlays = useCallback(() => {
    setAiOpen(false);
    setTranslateOpen(false);
    setFolderOpen(false);
    closeHub();
    closeRoleplay();
  }, [closeHub]);

  // Khách chưa có trợ thủ để quản lý
  const openCompanions = () => {
    if (isTokenValid()) openHub();
    else navigate("/login?next=/");
  };

  const chatFromHub = () => {
    closeHub();
    closeRoleplay();
    setAiOpen(true);
  };

  const talkFromHub = (companionId) => {
    closeHub();
    setAiOpen(false);
    openRoleplay({ companionId });
  };

  useEffect(() => {
    const openAi = () => setAiOpen(true);
    window.addEventListener("ggquiz:open-ai", openAi);
    return () => window.removeEventListener("ggquiz:open-ai", openAi);
  }, []);

  return (
    <PlannerNotificationsProvider>
    <div className="gg-shell min-h-screen bg-gg-bg text-gg-text transition-colors">
      <Sidebar
        isMobileMenuOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onOpenTranslate={() => setTranslateOpen(true)}
        onToggleAi={openCompanions}
        aiOpen={hubOpen}
        onCreateFolder={createFolder}
      />
      <Topbar
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        isCollapsed={isCollapsed}
        aiOpen={aiOpen}
        aiSidebarWidth={AI_SIDEBAR_WIDTH}
      />
      {/* Khung trò chuyện thả xuống bên phải: từ md trở lên nội dung lùi theo bề rộng của nó,
          màn hẹp thì khung phủ lên trang. */}
      <main
        className={`gg-main pt-16 transition-all duration-300 ${isCollapsed ? "md:ml-20" : "md:ml-64"} ${
          aiOpen ? "md:mr-(--gg-ai-width)" : ""
        }`}
        style={{ "--gg-ai-width": `${AI_SIDEBAR_WIDTH}px` }}
      >
        {/* Trang tải lười: khung (thanh bên, thanh đầu) vẫn đứng yên trong lúc chờ */}
        <Suspense fallback={<ThematicLoader size="page" />}>{children || <Outlet />}</Suspense>
        <AppFooter />
      </main>

      <LazyMount active={translateOpen}>
        <TranslateModal open={translateOpen} onClose={() => setTranslateOpen(false)} />
      </LazyMount>
      <CreateFolderModal
        open={folderOpen}
        onClose={closeFolder}
        onCreated={(folder) => {
          closeFolder();
          navigate(`/folder/${folder.id}`);
        }}
      />
      <TourHost onStart={closeOverlays} onMenu={setIsMobileMenuOpen} />
      <RoleplayHost />
      <LazyMount active={hubOpen}>
        <CompanionHub onChat={chatFromHub} onTalk={talkFromHub} />
      </LazyMount>
      <AiLauncher hidden={aiOpen} onOpen={() => setAiOpen(true)} />
      <AiErrorBoundary>
        <AiAssistantShell open={aiOpen} onClose={() => setAiOpen(false)} />
      </AiErrorBoundary>
    </div>
    </PlannerNotificationsProvider>
  );
}

function MainLayout(props) {
  return (
    <CompanionProvider>
      <Shell {...props} />
    </CompanionProvider>
  );
}

export default MainLayout;
