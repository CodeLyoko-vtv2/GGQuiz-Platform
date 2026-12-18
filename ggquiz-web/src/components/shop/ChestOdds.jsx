// Bảng tỉ lệ rơi công khai của rương (từ GET /api/economy: checkIn.chestOdds, tính ở backend domain/checkin.js
// bằng đúng các con số dùng khi mở rương). Mỗi dòng: { item, chance, min?, max? }.
import { CHEST_INFO, EGG_INFO, ITEM_ART } from "../../domain/shop";
import { intlLocale, t } from "../../i18n";
import StudyDialog from "../studyset/StudyDialog";
import Coin from "../rewards/Coin";
import EggArt from "./EggArt";

const CHEST_ORDER = ["day5", "day12", "day21", "birthday"];

const ITEMS = {
  coin: { icon: () => <Coin className="h-6 w-6" />, name: () => "GGCoin" },
  key: { icon: () => <img src={ITEM_ART.key} alt="" className="h-7 w-7 object-contain" />, name: () => t("Chìa khóa") },
  egg_common: { icon: () => <EggArt tier="common" className="h-7 w-7" />, name: () => t(EGG_INFO.common.name) },
  egg_rare: { icon: () => <EggArt tier="rare" className="h-7 w-7" />, name: () => t(EGG_INFO.rare.name) },
  egg_legendary: { icon: () => <EggArt tier="legendary" className="h-7 w-7" />, name: () => t(EGG_INFO.legendary.name) },
};

function amountOf(row, number) {
  if (row.min == null) return "1";
  return row.min === row.max ? number.format(row.min) : `${number.format(row.min)}–${number.format(row.max)}`;
}

/** Bảng tỉ lệ của một loại rương. */
export function ChestOddsTable({ odds = [] }) {
  const locale = intlLocale();
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const number = new Intl.NumberFormat(locale);
  const rows = odds.filter((row) => ITEMS[row.item]);
  if (!rows.length) return null;

  return (
    <table className="gg-odds w-full text-sm">
      <thead>
        <tr>
          <th scope="col">{t("Vật phẩm")}</th>
          <th scope="col">{t("Số lượng")}</th>
          <th scope="col">{t("Tỉ lệ rơi")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const item = ITEMS[row.item];
          return (
            <tr key={row.item}>
              <td>
                <span className="flex items-center gap-2">
                  {item.icon()}
                  <span className="font-semibold text-gg-text">{item.name()}</span>
                </span>
              </td>
              <td className="font-mono">{amountOf(row, number)}</td>
              <td className="font-mono font-bold text-gg-text">{percent.format(row.chance)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function OddsNote() {
  return (
    <p className="text-xs text-gg-muted">
      {t("Mỗi dòng là một lần quay riêng: vật phẩm 100% luôn có, các vật phẩm khác rơi theo đúng tỉ lệ ghi ở đây. Lượng GGCoin ngẫu nhiên trong khoảng ghi ở cột Số lượng.")}
    </p>
  );
}

/** Tỉ lệ rơi của mọi loại rương; `focus` là rương được mở sẵn. */
function ChestOddsDialog({ odds, focus = null, onClose }) {
  return (
    <StudyDialog title={t("Tỉ lệ rơi của rương")} onClose={onClose}>
      <div className="space-y-3">
        <OddsNote />
        {CHEST_ORDER.filter((kind) => odds?.[kind]).map((kind) => {
          const info = CHEST_INFO[kind];
          return (
            <details key={kind} open={kind === focus || undefined} className="gg-odds-chest border border-gg-border">
              <summary className="flex cursor-pointer items-center gap-3 p-2">
                <img src={info.art} alt="" className="h-10 w-10 object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-gg-text">{t(info.name)}</span>
                  <span className="block text-xs text-gg-muted">{t(info.hint)}</span>
                </span>
              </summary>
              <div className="border-t border-gg-border p-2">
                <ChestOddsTable odds={odds[kind]} />
              </div>
            </details>
          );
        })}
      </div>
    </StudyDialog>
  );
}

export default ChestOddsDialog;
