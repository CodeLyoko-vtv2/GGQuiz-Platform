/**
 * Bộ icon "Valorant Tactical": lưới 24×24, nét 1.9, đầu nét vuông, góc vát 45°,
 * điểm xuyết mảng đặc nhỏ (kim cương, lưỡi vát). Chỉ dùng currentColor nên theo màu chữ xung quanh, trừ
 * nhóm "Bí kíp và trang bị" ở cuối tệp có thêm điểm nhấn đỏ / cyan.
 * `fill` truyền vào tô phần khung (dấu trang đã lưu); mảng đặc nhỏ luôn được tô.
 */
import { useId } from "react";

const icon = (name, children) => {
  function ValorantIcon({ className = "h-5 w-5", ...props }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
        aria-hidden="true"
        focusable="false"
        className={className}
        data-icon={name}
        {...props}
      >
        {children}
      </svg>
    );
  }
  return ValorantIcon;
};

/** Mảng đặc: tô bằng màu chữ, không viền. */
const Solid = ({ d }) => <path d={d} fill="currentColor" stroke="none" />;

// —— Thanh điều hướng ——
export const HomeIcon = icon("home", <><path d="M3 11 12 3l9 8M5.5 10v10h13V10" /><Solid d="m12 11 3 3-3 3-3-3Z" /></>);
export const DecksIcon = icon("decks", <><path d="M8 7h10l2 2v12H8Z" /><path d="M5 17V3h11" /><Solid d="m14 11 2.6 3-2.6 3-2.6-3Z" /></>);
export const LibraryIcon = icon("library", <><path d="M4 4h4v16H4zM10 4h4v16h-4z" /><path d="m16 5 3.5-1L22 19l-3.5 1Z" /><Solid d="M5 15h2v3H5zM11 6h2v3h-2z" /></>);
export const VipIcon = icon("vip", <><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5Z" /><Solid d="m12 12 2 2.5-2 2.5-2-2.5Z" /></>);
export const BackpackIcon = icon("backpack", <><path d="M5 9l3-3h8l3 3v12H5Z" /><path d="M9 6V3h6v3M9 21v-7h6v7" /><Solid d="M10 10h4v1.8h-4z" /></>);
export const ScheduleIcon = icon("schedule", <><path d="M20 10V5H4v15h7" /><path d="M8 3v4M16 3v4M4 9.5h16" /><path d="m17 12 5 5-5 5-5-5Z" /><path d="M17 15v2h1.5" /></>);

// —— Thao tác chung ——
export const PlusIcon = icon("plus", <path d="M12 4v16M4 12h16" />);
export const FolderPlusIcon = icon("folder-plus", <><path d="M3 5h6l2 3h10v11l-2 2H3Z" /><path d="M12 11.5v6M9 14.5h6" /></>);
export const FolderIcon = icon("folder", <><path d="M3 5h6l2 3h10v11l-2 2H3Z" /><Solid d="M3 12h5l-2 2H3Z" /></>);
export const ChevronsLeftIcon = icon("chevrons-left", <path d="m12 6-6 6 6 6M19 6l-6 6 6 6" />);
export const ChevronsRightIcon = icon("chevrons-right", <path d="m5 6 6 6-6 6M12 6l6 6-6 6" />);
export const CloseIcon = icon("close", <path d="m5 5 14 14M19 5 5 19" />);
export const MenuIcon = icon("menu", <><path d="M3 6h18M3 12h13M3 18h18" /><Solid d="m19 9.5 2.5 2.5-2.5 2.5-2.5-2.5Z" /></>);
export const SearchIcon = icon("search", <><path d="M8 3h5l4.5 4.5v5L13 17H8l-4.5-4.5v-5Z" /><path d="m15.5 15.5 5.5 5.5" /></>);
export const PaletteIcon = icon("palette", <><path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" /><Solid d="M12 2.5v19L2.5 12Z" /></>);
export const SoundOnIcon = icon("sound-on", <><path d="M3 9h4l5-5v16l-5-5H3Z" /><path d="M15.5 9.5 17 11v2l-1.5 1.5M18.5 6.5 21 9v6l-2.5 2.5" /></>);
export const SoundOffIcon = icon("sound-off", <><path d="M3 9h4l5-5v16l-5-5H3Z" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" /></>);
export const BellIcon = icon("bell", <><path d="M6 17V9l3-4h6l3 4v8M3.5 17h17M12 5V2.5" /><Solid d="M9.5 19.5h5L12 22Z" /></>);
export const CompassIcon = icon("compass", <><path d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z" /><Solid d="m16 8-2.5 5.5-3-3Z" /></>);
export const DoorIcon = icon("door", <><path d="M13 3h7v18h-7" /><path d="M3 12h11M10 8l4 4-4 4" /><Solid d="M17 10.5 18.5 12 17 13.5 15.5 12Z" /></>);

// Cửa hàng: túi vũ khí vát góc có quai
export const ShopIcon = icon("shop", <><path d="M4 8h16v10l-3 3H4Z" /><path d="M8.5 11V5.5L10 4h4l1.5 1.5V11" /><Solid d="m12 13 2.5 2.5L12 18l-2.5-2.5Z" /></>);

// —— Thẻ tài liệu ——
export const BookmarkIcon = icon("bookmark", <path d="M6 3h12v18l-6-5-6 5Z" />);
export const EyeIcon = icon("eye", <><path d="M2 12 7 6.5h10L22 12l-5 5.5H7Z" /><Solid d="m12 9 3 3-3 3-3-3Z" /></>);
export const UserIcon = icon("user", <><path d="M9 3h6l2 2v5l-2 2H9l-2-2V5Z" /><path d="M4 21v-3l4-3h8l4 3v3" /></>);
export const BookIcon = icon("book", <><path d="M12 6 3 4v14l9 2 9-2V4Z" /><path d="M12 6v14" /></>);
export const QuestionIcon = icon("question", <><path d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z" /><path d="M9.5 9.5 11 8h2l1.500 1.5v1.500L12 13v1" /><Solid d="M11 16h2v2h-2z" /></>);
export const ClockIcon = icon("clock", <><path d="M8 3h8l5 5v8l-5 5H8l-5-5V8Z" /><path d="M12 7.5V12h4" /></>);
export const PracticeIcon = icon("practice", <><path d="M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16Z" /><path d="M12 1.5v5M12 17.500v5M1.500 12h5M17.500 12h5" /><Solid d="m12 9.5 2.5 2.5-2.5 2.5L9.5 12Z" /></>);
export const CompletedIcon = icon("completed", <><path d="M5 21V3h13l-3 4.5 3 4.5H5" /><Solid d="m9 5.5 2 2-2 2-2-2Z" /></>);
export const StagesIcon = icon("stages", <><path d="M6 18h9L9 12h7" /><Solid d="m4.500 15 3 3-3 3-3-3ZM18.500 6l3 3-3 3-3-3Z" /></>);
export const DownloadIcon = icon("download", <><path d="M12 3v12M7 11l5 5 5-5" /><path d="M4 17v4h16v-4" /></>);
export const MoreIcon = icon("more", <Solid d="M5 9.800 7.200 12 5 14.200 2.800 12ZM12 9.800l2.200 2.200-2.200 2.200L9.800 12ZM19 9.800l2.200 2.200-2.200 2.200-2.200-2.200Z" />);
export const ShareIcon = icon("share", <><path d="M10 6H4v14h14v-6" /><path d="M13 3h8v8M21 3l-9.5 9.5" /></>);
export const PencilIcon = icon("pencil", <><path d="m4 20 1-5L16 4l4 4L9 19Z" /><path d="m13.500 6.500 4 4" /></>);
export const CalendarAddIcon = icon("calendar-add", <><path d="M20 11V5H4v15h8" /><path d="M8 3v4M16 3v4M4 10h16M18 14v8M14 18h8" /></>);
export const TrashIcon = icon("trash", <><path d="M4 7h16M9 7V3h6v4M6 7l1 14h10l1-14" /><path d="M10 11v6M14 11v6" /></>);
export const SparkIcon = icon("spark", <><path d="m10 3 2.200 6.800L19 12l-6.800 2.200L10 21l-2.200-6.800L1 12l6.800-2.200Z" /><Solid d="m19 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" /></>);
export const PenLineIcon = icon("pen-line", <><path d="m4 17 1-4L15 3l4 4L9 17Z" /><path d="M4 21h16" /></>);

// —— Bí kíp và trang bị: nhiều màu (--gg-icon-hot đỏ, --gg-icon-cool cyan), lớp trước khoét viền lớp sau ——
const CANVAS = { x: 0, y: 0, width: 24, height: 24 };

/** Khung SVG cho icon nhiều lớp: `children(id)` nhận tiền tố id riêng để đặt mặt nạ. */
function Layered({ name, className = "h-5 w-5", children, ...props }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`gg-art ${className}`}
      data-icon={name}
      {...props}
    >
      {children(id)}
    </svg>
  );
}

/** Mặt nạ khoét hình `d` (kèm viền rộng `gap`) khỏi lớp phía sau. */
const Cut = ({ id, d, gap }) => (
  <mask id={id} maskUnits="userSpaceOnUse" {...CANVAS}>
    <rect {...CANVAS} fill="#fff" />
    <path d={d} fill="#000" stroke="#000" strokeWidth={gap} />
  </mask>
);

const SLATE = "M7 11h9.500l2 2v9H8l-2-2v-8Z";
const DRAGON_HEAD = "M9 7.100 11.900 5 11 2.600l3.500 2.500 3 .600 2.500 2.800-1.600 1.600h-3.400l2.800 1.500-2.200 1.100-3.600-.800-2.400-2.300ZM13.200 6.400l2.200 1-2.200.400Z";
const DRAGON_NECK = "M9.300 6.800 5.400 8 3 11.200v5.300h3v-4.200l1.500-1.800 2.600-1Z";
const DRAGON_TAIL = "M19 16.500h2.200l1.300 3.300-2.800 3.500H10v-2.100h8.400l1.200-1.500-1.200-2ZM11 19.600l-5.200 2.700L11 24Z";
// Phần gốc cổ và cánh nằm sau bản dữ liệu
const DRAGON_BACK = "M3 16.500h3l3 3v2.500ZM9 13.500.300 9.500 1.900 8.200.300 5.500l2.500-.800L1.600.800 9.500 6ZM15 12.500 23.700 1l-.7 5.8-2 .4 1.800 3.600-2.600.2.5 3.500-4.200.500Z";
// Khe giữa các đốt giáp trên cổ rồng
const NECK_JOINTS = "M2.800 13.800h3.400M4.200 9.300l2.300 2.200M7.200 7.200 8.300 10";

/** Bí kíp luyện rồng: rồng cơ khí đứng sau bản dữ liệu chiến thuật, cổ và đuôi vòng ra phía trước. */
export function ScrollDragonIcon(props) {
  const front = `${DRAGON_HEAD}${DRAGON_NECK}${DRAGON_TAIL}`;
  return (
    <Layered name="scroll-dragon" {...props}>
      {(id) => (
        <>
          <Cut id={`${id}-front`} d={front} gap="1.5" />
          <Cut id={`${id}-behind`} d={`${SLATE}${front}`} gap="1.8" />
          <mask id={`${id}-joints`} maskUnits="userSpaceOnUse" {...CANVAS}>
            <rect {...CANVAS} fill="#fff" />
            <path d={NECK_JOINTS} stroke="#000" strokeWidth=".7" />
          </mask>
          <path className="gg-art__cool" mask={`url(#${id}-behind)`} d={DRAGON_BACK} />
          <g mask={`url(#${id}-front)`} fill="none" stroke="currentColor">
            <path d={SLATE} strokeWidth="1.7" />
            <path d="M9 16h7M9 18.800h5" strokeWidth="1.3" />
          </g>
          <path className="gg-art__hot" fillRule="evenodd" d={DRAGON_HEAD} />
          <path className="gg-art__hot" mask={`url(#${id}-joints)`} d={DRAGON_NECK} />
          <path className="gg-art__hot" d={DRAGON_TAIL} />
        </>
      )}
    </Layered>
  );
}

const STYLUS_BODY = "M19.5 1 23 4.500 12.500 15 9 11.500Z";
const STYLUS_TIP = "M8.300 12.200l3.500 3.500-5.800 2.300Z";

/** Tạo bí kíp: bản dữ liệu chiến thuật, bút cảm ứng laser vắt chéo phía trước. */
export function ScrollStylusIcon(props) {
  return (
    <Layered name="scroll-stylus" {...props}>
      {(id) => (
        <>
          <Cut id={id} d={`${STYLUS_BODY}${STYLUS_TIP}`} gap="2.800" />
          <g mask={`url(#${id})`} fill="none" stroke="currentColor">
            <path d="M4 3.500h11l2 2V21l-2 2H4l-2-2V5.500Z" strokeWidth="1.900" />
            <path d="M5.500 8h7M5.500 12h3M9 19h5" strokeWidth="1.600" />
          </g>
          <path d={STYLUS_BODY} />
          <path className="gg-art__hot" d={STYLUS_TIP} />
          <path className="gg-art__cool" d="M3.200 19.300 4.700 17.800l1.500 1.500-1.500 1.500Z" />
        </>
      )}
    </Layered>
  );
}

/** Tạo thủ công: bút cảm ứng laser chiến thuật, tách từ icon Tạo bí kíp. */
export function StylusIcon(props) {
  return (
    <Layered name="stylus" {...props}>
      {(id) => (
        <>
          <Cut id={id} d="M12.500 6.500l5 5" gap="1.300" />
          <path mask={`url(#${id})`} d="M17 1.500 22.500 7 11 18.500 5.500 13Z" />
          <path className="gg-art__hot" d="M4.700 14l5.300 5.300L2 22Z" />
          <path className="gg-art__cool" d="M13 20.500h9v1.800h-9Z" />
        </>
      )}
    </Layered>
  );
}

/** Trang bị / Tạo hành trang: dao găm chiến thuật, mũ giáp kính Radianite và khiên năng lượng. */
export function GearKitIcon(props) {
  return (
    <Layered name="gear-kit" {...props}>
      {() => (
        <>
          <path d="M7 .8V14H3V5.500ZM1.500 14.800h7v2h-7Z" />
          <path className="gg-art__hot" d="M3.500 17.600h3v4L5 23.200l-1.500-1.600Z" />
          <path d="M13 1h6l3 3v6h-3.200l-1.200-2h-3.200l-1.200 2H10V4Z" />
          <path className="gg-art__cool" d="M11.300 3.800h9.400l-1.600 2.400h-6.200Z" />
          <path d="M10.800 12.800h11v5.100l-5.500 5.300-5.500-5.300Z" fill="none" stroke="currentColor" strokeWidth="1.700" />
          <path className="gg-art__hot" d="m16.300 14.800 2.500 2.800-2.500 2.800-2.500-2.800Z" />
        </>
      )}
    </Layered>
  );
}
