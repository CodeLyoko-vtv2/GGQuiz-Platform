import { Flame, ShieldPlus, Snowflake, Swords } from "lucide-react";
import { keepFocus } from "./controls";
import { ITEM_TEXT, TANK_TEXT } from "./labels";
import TankImage from "./TankImage";
import { findTank, ITEM_IDS, ITEM_KEYS } from "../../../domain/bangbang/config";
import { t } from "../../../i18n";

const ITEM_ICONS = { repair: ShieldPlus, rage: Flame, emp: Snowflake, firepower: Swords };

/** Nút tuyệt chiêu của từng chiến xa, đầy thanh nộ mới bấm được. */
export function SquadBar({ squad, tanks, hasEnemies, onUltimate }) {
  return (
    <div className="gg-bang-squad" role="group" aria-label={t("Tuyệt chiêu")}>
      {squad.map((id, slot) => {
        const tank = findTank(id);
        const { rage, busy } = tanks[slot];
        const ready = rage >= 100 && !busy && hasEnemies;
        const name = TANK_TEXT[id].ultimate;
        return (
          <button
            key={id}
            type="button"
            className="gg-tool gg-bang-ult"
            data-ready={ready}
            style={{ "--tank": tank.color }}
            disabled={!ready}
            onMouseDown={keepFocus}
            onClick={() => onUltimate(slot)}
            aria-label={`${tank.name}: ${name} (${rage}%)`}
            title={`${name} · ${slot + 1}`}
          >
            <span className="gg-bang-ult__rage" style={{ height: `${rage}%` }} aria-hidden="true" />
            <TankImage tank={tank} className="h-9 w-9 shrink-0" />
            <span className="gg-bang-ult__name">{name}</span>
            <kbd className="gg-bang-key">{slot + 1}</kbd>
          </button>
        );
      })}
    </div>
  );
}

export function ItemBar({ items, onItem }) {
  return (
    <div className="gg-bang-items" role="group" aria-label={t("Vật phẩm")}>
      {ITEM_IDS.map((id) => {
        const Icon = ITEM_ICONS[id];
        const label = `${ITEM_TEXT[id].name}: ${ITEM_TEXT[id].detail}`;
        return (
          <button
            key={id}
            type="button"
            className="gg-tool gg-bang-item"
            disabled={!items[id]}
            onMouseDown={keepFocus}
            onClick={() => onItem(id)}
            aria-label={`${label} (${items[id]})`}
            title={`${label} · ${ITEM_KEYS[id].toUpperCase()}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="gg-bang-item__count">{items[id]}</span>
            <kbd className="gg-bang-key">{ITEM_KEYS[id].toUpperCase()}</kbd>
          </button>
        );
      })}
    </div>
  );
}
