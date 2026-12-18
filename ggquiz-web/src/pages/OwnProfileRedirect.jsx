import { Navigate } from "react-router-dom";
import { useUserSettings } from "../context/UserSettingsContext";
import { profilePath } from "../domain/username";
import ThematicLoader from "../components/common/ThematicLoader";

/** Đường dẫn cũ /profile: chuyển tới hồ sơ của chính mình. */
function OwnProfileRedirect() {
  const { user } = useUserSettings();
  const path = user ? profilePath(user) : "";
  return path ? <Navigate to={path} replace /> : <ThematicLoader size="page" />;
}

export default OwnProfileRedirect;
