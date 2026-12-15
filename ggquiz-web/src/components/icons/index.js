/**
 * Icon đổi theo phong cách: Valorant dùng bộ riêng (ValorantIcons), phong cách khác giữ lucide.
 * Nơi dùng chỉ cần đổi dòng import, không phải tự kiểm tra phong cách.
 */
import { createElement } from "react";
import * as lucide from "lucide-react";
import * as valorant from "./ValorantIcons";
import * as fantasy from "./FantasyIcons";
import useUiStyle from "../../hooks/useUiStyle";
import BatHeadIcon from "../brand/BatHeadIcon";
import { GiBattleGear, GiCardPick, GiCardRandom, GiKnapsack, GiScrollQuill } from "react-icons/gi";

const styled = (Valorant, Fallback) =>
  function StyledIcon(props) {
    const { uiStyle } = useUiStyle();
    return createElement(uiStyle === "valorant" ? Valorant : Fallback, props);
  };

export const Bell = styled(valorant.BellIcon, lucide.Bell);
export const Bookmark = styled(valorant.BookmarkIcon, lucide.Bookmark);
export const BookOpen = styled(valorant.BookIcon, lucide.BookOpen);
// Trợ thủ linh thú dùng đầu dơi ở cả hai phong cách
export const Bot = BatHeadIcon;
export const CalendarPlus = styled(valorant.CalendarAddIcon, lucide.CalendarPlus);
export const ChevronsLeft = styled(valorant.ChevronsLeftIcon, lucide.ChevronsLeft);
export const ChevronsRight = styled(valorant.ChevronsRightIcon, lucide.ChevronsRight);
export const CircleHelp = styled(valorant.QuestionIcon, lucide.CircleHelp);
// Chỉ số trên thẻ học liệu: lượt hoàn thành (cờ đích) và số chặng của hành trang
export const Completed = styled(valorant.CompletedIcon, lucide.Flag);
export const Stages = styled(valorant.StagesIcon, lucide.Route);
export const Compass = styled(valorant.CompassIcon, lucide.Compass);
export const ClipboardCheck = styled(valorant.PracticeIcon, lucide.ClipboardCheck);
export const Clock = styled(valorant.ClockIcon, lucide.Clock);
export const DoorOpen = styled(valorant.DoorIcon, lucide.DoorOpen);
export const Download = styled(valorant.DownloadIcon, lucide.Download);
export const Eye = styled(valorant.EyeIcon, lucide.Eye);
export const Folder = styled(valorant.FolderIcon, lucide.Folder);
export const FolderPlus = styled(valorant.FolderPlusIcon, lucide.FolderPlus);
export const Backpack = styled(valorant.BackpackIcon, GiKnapsack);
// Bộ thẻ: cùng biểu tượng với mục Thẻ bài ma thuật trên thanh điều hướng
export const Decks = styled(valorant.DecksIcon, GiCardRandom);
export const Library = styled(valorant.LibraryIcon, lucide.Library);
export const Menu = styled(valorant.MenuIcon, lucide.Menu);
export const MoreHorizontal = styled(valorant.MoreIcon, lucide.MoreHorizontal);
export const Palette = styled(valorant.PaletteIcon, lucide.Palette);
export const Pencil = styled(valorant.PencilIcon, lucide.Pencil);
export const PenLine = styled(valorant.PenLineIcon, lucide.PenLine);
export const Plus = styled(valorant.PlusIcon, lucide.Plus);
// Bí kíp: rồng quanh cuộn bí kíp (Fantasy) hoặc quanh bản dữ liệu chiến thuật (Valorant)
export const ScrollText = styled(valorant.ScrollDragonIcon, fantasy.ScrollDragonIcon);
// Nút tạo mới dùng đúng biểu tượng của mục tương ứng trong "Chế tạo nhanh"
export const CreateDeck = styled(valorant.DecksIcon, GiCardPick);
export const CreateScroll = styled(valorant.ScrollStylusIcon, GiScrollQuill);
// Trang bị học liệu vào hành trang (nút "Tạo hành trang" dùng Backpack)
export const BattleGear = styled(valorant.GearKitIcon, GiBattleGear);
// Tạo thủ công
export const Quill = styled(valorant.StylusIcon, fantasy.QuillIcon);
export const Shop = styled(valorant.ShopIcon, lucide.Store);
export const Search = styled(valorant.SearchIcon, lucide.Search);
export const Share2 = styled(valorant.ShareIcon, lucide.Share2);
export const Sparkles = styled(valorant.SparkIcon, lucide.Sparkles);
export const Trash2 = styled(valorant.TrashIcon, lucide.Trash2);
export const User = styled(valorant.UserIcon, lucide.User);
export const Volume2 = styled(valorant.SoundOnIcon, lucide.Volume2);
export const VolumeX = styled(valorant.SoundOffIcon, lucide.VolumeX);
export const X = styled(valorant.CloseIcon, lucide.X);
