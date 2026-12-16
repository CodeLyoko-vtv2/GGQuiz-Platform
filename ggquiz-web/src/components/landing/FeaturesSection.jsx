import { Languages } from "lucide-react";
import { Backpack, BookOpen, Bot, Decks, ScrollText } from "../icons";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";

/**
 * Lưới Bento bốn ô: hai ô rộng (cột trái lớn, hàng dưới phải dài) xen hai ô vừa.
 * `span`: lớp lưới của ô trên màn hình rộng; `points`: các ý ngắn dưới mô tả.
 */
const TILES = [
  {
    id: "decks",
    span: "sm:col-span-2 lg:col-span-4 lg:row-span-2",
    icons: [Decks],
    get title() { return t("{decks} 3D & Chiến Cơ Huyền Thoại", { decks: FEATURES.decks.label }); },
    get text() { return t("Mỗi từ là một xấp bài xòe tay: thuật ngữ cùng tối đa 4 định nghĩa, ảnh minh họa và phát âm chuẩn."); },
    get points() {
      return [
        t("Tìm ảnh theo phong cách: minh họa, ảnh thực tế, biểu tượng, hoặc nhờ AI vẽ"),
        t("Chiến Cơ Huyền Thoại: nói đúng đáp án để khai hỏa, nhận diện giọng nói tự nhiên"),
        t("Thêm 3 trò chơi luyện nghe, viết và đọc trên cùng bộ thẻ"),
      ];
    },
  },
  {
    id: "scrolls",
    span: "lg:col-span-2",
    icons: [ScrollText],
    get title() { return t("{scrolls} & Phòng thi chuẩn mực", { scrolls: FEATURES.scrolls.label }); },
    get text() { return t("Dán tài liệu dài, Siêu thú tách và soạn đề trên 50 câu. Thi thử chấm điểm tức thì; tổ chức thi trực tuyến có giám sát chống gian lận."); },
  },
  {
    id: "library",
    span: "lg:col-span-2",
    icons: [BookOpen, Languages],
    get title() { return t("{library} & {translator}", { library: FEATURES.library.label, translator: FEATURES.translator.label }); },
    get text() { return t("Kho sách giáo khoa và tài liệu số hóa, lật trang như sách thật, kèm lời giải tương tác và tra dịch tức thì văn bản, ảnh, tài liệu."); },
  },
  {
    id: "inventory",
    span: "sm:col-span-2 lg:col-span-6",
    icons: [Backpack, Bot],
    get title() { return t("{inventory} & {assistant}", { inventory: FEATURES.inventory.label, assistant: FEATURES.assistant.label }); },
    get text() { return t("Vượt từng chặng trên bản đồ để mở kho báu, ấp trứng nở Siêu thú mới, trò chuyện bằng bong bóng Manga và Hợp thể 5 Siêu thú thành một Gattai."); },
    get points() {
      return [
        t("Chặng chỉ tính khi học thật: 100% bộ thẻ, thắng trò chơi, đạt 8.0 bí kíp, đọc tới đích"),
        t("Hợp thể: Đầu, Tay phải, Tay trái, Chân phải, Chân trái"),
        t("Tách rời bất cứ lúc nào"),
      ];
    },
  },
];

function Tile({ tile, index }) {
  return (
    <Reveal delay={index * 0.07} className={`h-full ${tile.span}`}>
      <article className="gg-bento gg-corners group relative flex h-full flex-col overflow-hidden border border-gg-accent/20 bg-gg-panel p-6 transition duration-300 hover:-translate-y-1 hover:border-gg-accent sm:p-7">
        <div className="flex gap-2">
          {tile.icons.map((Icon, i) => (
            <span
              key={i}
              className="gg-cut-sm grid h-12 w-12 place-items-center bg-gg-accent/15 text-gg-accent-text transition group-hover:bg-gg-accent group-hover:text-gg-on-accent"
            >
              <Icon className="h-6 w-6" />
            </span>
          ))}
        </div>
        <h3 className="mt-5 font-display text-xl font-bold tracking-wide text-gg-text uppercase sm:text-2xl">{tile.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-gg-muted sm:text-base">{tile.text}</p>
        {tile.points ? (
          <ul className="mt-5 space-y-2">
            {tile.points.map((point) => (
              <li key={point} className="flex items-start gap-2 text-sm text-gg-text">
                <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gg-accent" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        ) : null}
        <span className="gg-bento__index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      </article>
    </Reveal>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent-text uppercase">{t("Tính năng")}</p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-gg-text uppercase sm:text-4xl">
            {t("Mọi công cụ học tập trong một thế giới")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gg-muted sm:text-base">
            {t("Thẻ bài, bí kíp, sách và hành trang dùng chung một kho học liệu, có Siêu thú hộ mệnh ở bên.")}
          </p>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {TILES.map((tile, index) => (
            <Tile key={tile.id} tile={tile} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
