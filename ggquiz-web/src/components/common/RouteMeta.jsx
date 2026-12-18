import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { FEATURES } from "../../domain/features";
import { documentTitle, titleKeyOf } from "../../domain/routeMeta";
import { isSignedIn } from "../landing/session";
import { t, useLocale } from "../../i18n";

const LABELS = {
  home: () => FEATURES.home.label,
  decks: () => FEATURES.decks.label,
  deck: () => t("Bộ thẻ"),
  createDeck: () => t("Tạo bộ thẻ"),
  editDeck: () => t("Chỉnh sửa bộ thẻ"),
  scrolls: () => FEATURES.scrolls.label,
  createScroll: () => t("Tạo bí kíp"),
  scroll: () => t("Bí kíp"),
  liveRoom: () => t("Phòng thi"),
  library: () => FEATURES.library.label,
  inventory: () => FEATURES.inventory.label,
  backpack: () => t("Hành trang"),
  schedule: () => FEATURES.schedule.label,
  shop: () => t("Cửa hàng"),
  topUp: () => t("Nạp GGCoin"),
  search: () => t("Tìm kiếm"),
  achievements: () => t("Thành tựu"),
  profile: () => t("Hồ sơ"),
  help: () => t("Trung tâm trợ giúp"),
  terms: () => t("Điều khoản sử dụng"),
  privacy: () => t("Chính sách bảo mật"),
  minors: () => t("Chính sách bảo vệ người học dưới 18 tuổi"),
  login: () => t("Đăng nhập"),
  register: () => t("Đăng ký"),
  verify: () => t("Xác nhận email"),
  forgot: () => t("Quên mật khẩu"),
  welcome: () => "",
};

const DESCRIPTION = () =>
  t("GGQuiz: nền tảng học ngoại ngữ và luyện thi đa tiện ích cho mọi người học, có thẻ bài từ vựng, bí kíp luyện đề, sách tương tác và Siêu thú hộ mệnh AI.");

/** Đặt document.title và thẻ meta description theo trang đang mở và ngôn ngữ giao diện. */
function RouteMeta() {
  const { pathname } = useLocation();
  const locale = useLocale();

  useEffect(() => {
    const key = titleKeyOf(pathname, isSignedIn());
    const name = key && LABELS[key] ? LABELS[key]() : "";
    document.title = documentTitle(name, "GGQuiz", t("Nền tảng học ngoại ngữ đa tiện ích##tabTitle"));
    document.querySelector('meta[name="description"]')?.setAttribute("content", DESCRIPTION());
  }, [pathname, locale]);

  return null;
}

export default RouteMeta;
