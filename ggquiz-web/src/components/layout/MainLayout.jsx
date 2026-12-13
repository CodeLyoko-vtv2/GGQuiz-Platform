import { useCallback, useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import TranslateModal from "../TranslateModal";
import CreateFolderModal from "../CreateFolderModal";
import { isTokenValid } from "../../api/client";
import AiAssistantShell, { AI_SIDEBAR_WIDTH } from "../ai/AiAssistantShell";
import AiErrorBoundary from "../ai/AiErrorBoundary";
import { FEATURES } from "../../domain/features";
import { PlannerNotificationsProvider } from "../../context/PlannerNotificationsContext";

function MainLayout({ children }) {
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
        onToggleAi={() => setAiOpen((prev) => !prev)}
        aiOpen={aiOpen}
        onCreateFolder={createFolder}
      />
      <Topbar
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        isCollapsed={isCollapsed}
        aiOpen={aiOpen}
        aiSidebarWidth={AI_SIDEBAR_WIDTH}
      />
      <main
        className={`gg-main pt-16 transition-all duration-300 ${
          isCollapsed ? "md:ml-20" : "md:ml-64"
        }`}
        style={{
          marginRight: aiOpen ? `min(${AI_SIDEBAR_WIDTH}px, 100vw)` : 0,
        }}
      >
        {children || <Outlet />}
      </main>

      <TranslateModal open={translateOpen} onClose={() => setTranslateOpen(false)} />
      <CreateFolderModal
        open={folderOpen}
        onClose={closeFolder}
        onCreated={(folder) => {
          closeFolder();
          navigate(`/folder/${folder.id}`);
        }}
      />
      <AiErrorBoundary>
        <AiAssistantShell open={aiOpen} onClose={() => setAiOpen(false)} />
      </AiErrorBoundary>
    </div>
    </PlannerNotificationsProvider>
  );
}

export default MainLayout;
