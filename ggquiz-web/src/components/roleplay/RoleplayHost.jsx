import { lazy, Suspense, useEffect } from "react";
import { useLocation } from "react-router-dom";
import ThematicLoader from "../common/ThematicLoader";
import { closeRoleplay, useRoleplayRequest } from "./roleplayStore";

const RoleplayRoom = lazy(() => import("./RoleplayRoom"));

/** Nơi duy nhất dựng phòng hội thoại; đổi trang thì đóng phòng (micro và giọng đọc dừng theo). */
function RoleplayHost() {
  const request = useRoleplayRequest();
  const { pathname } = useLocation();

  useEffect(() => closeRoleplay, [pathname]);

  if (!request) return null;
  return (
    <Suspense
      fallback={
        <div className="gg-rp items-center justify-center">
          <ThematicLoader size="page" />
        </div>
      }
    >
      <RoleplayRoom key={request.key} companionId={request.companionId} studySetId={request.studySetId} onClose={closeRoleplay} />
    </Suspense>
  );
}

export default RoleplayHost;
