// Bảng điều khiển kiểu MOBA: máu, nộ, ô chiêu Q W E R, gợi ý và cửa hàng.
import { Flame, Heart, Lightbulb, Shield, Sparkles, Store, Swords, Wind, Zap } from "lucide-react";
import { HERO_NAME, ITEM_TEXT, SKILL_TEXT } from "./labels";
import { keepFocus } from "../bangbang/controls";
import { RAGE_MAX, SKILL_IDS, TORNADO } from "../../../domain/windBlade/config";
import { t } from "../../../i18n";

const SKILL_ICONS = { wall: Shield, dash: Wind, ult: Sparkles };

function Bar({ icon: Icon, label, value, max, tone }) {
  return (
    <div className="flex items-center gap-2" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <Icon className="h-4 w-4 shrink-0 text-gg-muted" aria-hidden="true" />
      <div className="gg-wind-bar" data-tone={tone}>
        <span style={{ width: `${(value / max) * 100}%` }} />
        <b>
          {value}/{max}
        </b>
      </div>
    </div>
  );
}

function Slot({ letter, hotkey, name, detail, icon: Icon, ready, cooldown, onClick, children }) {
  return (
    <button
      type="button"
      className="gg-tool gg-wind-skill"
      data-ready={ready}
      onMouseDown={keepFocus}
      onClick={onClick}
      aria-disabled={!ready}
      aria-label={`${letter}: ${name}`}
      title={hotkey ? `${name} (${hotkey}) — ${detail}` : `${name} — ${detail}`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      <b>{letter}</b>
      {hotkey ? <small>{hotkey}</small> : null}
      {cooldown > 0 ? <span className="gg-wind-skill__cooldown">{cooldown}</span> : null}
      {children}
    </button>
  );
}

export default function BattleHud({ hud, onSkill, onHint, onShop }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
      <div className="flex w-full flex-col gap-1 sm:w-52">
        <p className="font-display text-center text-sm leading-4 font-bold uppercase">{HERO_NAME}</p>
        <Bar icon={Heart} label={t("Máu")} value={hud.hp} max={hud.maxHp} tone="hp" />
        <Bar icon={Flame} label={t("Nộ")} value={hud.rage} max={RAGE_MAX} tone="rage" />
      </div>

      <div className="flex gap-1.5">
        <Slot
          letter="Q"
          name={t("Phong Nhận")}
          detail={t("Tự chém khi gõ đúng một từ; đòn thứ 3 phóng lốc xoáy.")}
          icon={hud.stacks === TORNADO.every - 1 ? Zap : Swords}
          ready
        >
          <span className="gg-wind-skill__stacks">
            {hud.stacks}/{TORNADO.every - 1}
          </span>
        </Slot>
        {SKILL_IDS.map((id) => (
          <Slot
            key={id}
            letter={SKILL_TEXT[id].letter}
            hotkey={SKILL_TEXT[id].key}
            name={SKILL_TEXT[id].name}
            detail={SKILL_TEXT[id].detail}
            icon={SKILL_ICONS[id]}
            ready={hud.skills[id].ready}
            cooldown={hud.skills[id].cooldown}
            onClick={() => onSkill(id)}
          />
        ))}
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          className="gg-tool h-11 gap-1.5 px-3 text-sm font-bold"
          onMouseDown={keepFocus}
          onClick={onHint}
          aria-label={t("Gợi ý 1 chữ cái (Tab)")}
          title={t("Gợi ý 1 chữ cái (Tab)")}
        >
          <Lightbulb className="h-4 w-4" />
          <span>Tab</span>
        </button>
        <button type="button" className="gg-tool h-11 gap-1.5 px-3 text-sm font-bold" onMouseDown={keepFocus} onClick={onShop} title="F4">
          <Store className="h-4 w-4" />
          <span className="uppercase">{t("Cửa hàng")}</span>
          <span className="font-mono text-gg-accent-text">{hud.gold}</span>
        </button>
      </div>

      {hud.items.length ? (
        <p className="w-full text-center text-[11px] text-gg-muted">{hud.items.map((id) => ITEM_TEXT[id].name).join(" · ")}</p>
      ) : null}
    </div>
  );
}
