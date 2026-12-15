/**
 * Cấu trúc thanh điều hướng trái. Mỗi mục có icon góc cạnh riêng (components/icons) cho Valorant
 * và icon nhập vai (react-icons/gi) cho Fantasy. Trợ thủ linh thú dùng đầu dơi ở cả hai; Bánh mì chuyển ngữ là
 * ổ bánh mì gối cắt lát ở cả hai, bản Valorant vẽ riêng (components/brand).
 * `hint` là câu mô tả ngắn hiện khi rê chuột (title) và trong tour.
 */
import {
  BackpackIcon,
  DecksIcon,
  HomeIcon,
  LibraryIcon,
  ScheduleIcon,
  ScrollDragonIcon,
  VipIcon,
} from "../icons/ValorantIcons";
import { ScrollDragonIcon as FantasyScrollDragonIcon } from "../icons/FantasyIcons";
import BanhMiLogo from "../brand/BanhMiLogo";
import BatHeadIcon from "../brand/BatHeadIcon";
import {
  GiBookshelf,
  GiCardRandom,
  GiCastle,
  GiImperialCrown,
  GiKnapsack,
  GiSandsOfTime,
  GiSlicedBread,
} from "react-icons/gi";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";

const item = (feature, icon, fantasyIcon, extra = {}) => ({
  id: extra.action || feature.path,
  to: extra.action ? undefined : feature.path,
  get label() { return feature.label; },
  icon,
  fantasyIcon,
  ...extra,
});

export const HOME_ITEM = item(FEATURES.home, HomeIcon, GiCastle);

/** "Gói VIP" ở cuối thanh điều hướng, mở thẳng thẻ VIP của Cửa hàng. Sáng khi đang ở thẻ đó. */
export const VIP_ITEM = {
  id: "vip",
  to: "/shop?tab=vip",
  get label() { return t("Gói VIP"); },
  icon: VipIcon,
  fantasyIcon: GiImperialCrown,
  vip: true,
  isActive: (location) => location.pathname === "/shop" && new URLSearchParams(location.search).get("tab") === "vip",
};

export const NAV_GROUPS = [
  {
    id: "knowledge",
    get title() { return t("Kho tàng tri thức"); },
    items: [
      item(FEATURES.decks, DecksIcon, GiCardRandom),
      item(FEATURES.scrolls, ScrollDragonIcon, FantasyScrollDragonIcon),
      item(FEATURES.library, LibraryIcon, GiBookshelf),
      item(FEATURES.inventory, BackpackIcon, GiKnapsack),
    ],
  },
  {
    id: "tools",
    get title() { return t("Bảo bối & Tiện ích"); },
    items: [
      item(FEATURES.assistant, BatHeadIcon, BatHeadIcon, {
        action: "open-ai",
        featured: true,
        get hint() { return t("Ấp trứng, nuôi dưỡng và đồng hành cùng linh thú chinh phục tri thức."); },
      }),
      item(FEATURES.translator, BanhMiLogo, GiSlicedBread, {
        action: "open-translate",
        get hint() { return t("Dịch nhanh văn bản, hình ảnh, tài liệu và trang web."); },
      }),
      item(FEATURES.schedule, ScheduleIcon, GiSandsOfTime),
    ],
  },
];
