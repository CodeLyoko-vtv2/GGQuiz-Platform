/**
 * Cấu trúc thanh điều hướng trái. Mỗi mục có icon góc cạnh riêng (components/icons) cho Valorant
 * và icon nhập vai (react-icons/gi) cho Fantasy. Trợ thủ linh thú dùng đầu dơi ở cả hai; Bánh mì chuyển ngữ là
 * ổ bánh mì gối cắt lát ở cả hai, bản Valorant vẽ riêng (components/brand).
 */
import {
  BackpackIcon,
  DecksIcon,
  HomeIcon,
  LibraryIcon,
  ScheduleIcon,
  ScrollDragonIcon,
} from "../icons/ValorantIcons";
import { ScrollDragonIcon as FantasyScrollDragonIcon } from "../icons/FantasyIcons";
import BanhMiLogo from "../brand/BanhMiLogo";
import BatHeadIcon from "../brand/BatHeadIcon";
import {
  GiBookshelf,
  GiCardRandom,
  GiCastle,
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
      item(FEATURES.assistant, BatHeadIcon, BatHeadIcon, { action: "open-ai", featured: true }),
      item(FEATURES.translator, BanhMiLogo, GiSlicedBread, { action: "open-translate" }),
      item(FEATURES.schedule, ScheduleIcon, GiSandsOfTime),
    ],
  },
];
