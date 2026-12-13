// Bảng điều khiển dưới sân: đặc vụ, máu / giáp, 4 kỹ năng, đạn và các thao tác.
import {
  ArrowBigLeft, ArrowBigRight, ArrowBigUp, Crosshair, RefreshCw, Shield, Sparkles, Zap,
} from "lucide-react";
import { Decks } from "../../icons";
import { keepFocus } from "../bangbang/controls";
import { SKILL_KEYS, SKILL_TEXT } from "./labels";
import { MAGAZINE, SKILL_IDS, SKILLS } from "../../../domain/valorantListen/config";
import { t } from "../../../i18n";

const SKILL_ICONS = { flash: Zap, shield: Shield, storm: Sparkles };

function Bar({ label, value, max, tone }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-10 shrink-0 text-[10px] font-bold tracking-widest text-gg-muted uppercase">{label}</span>
      <span className="gg-listen-bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <span style={{ width: `${(value / max) * 100}%`, background: tone }} />
      </span>
      <span className="font-display w-8 text-right text-sm font-bold tabular-nums">{value}</span>
    </div>
  );
}

function Skill({ id, state, icon, onUse }) {
  const Icon = SKILL_ICONS[id];
  const text = SKILL_TEXT[id];
  const keys = SKILL_KEYS[id];
  const label = `${text.name} (${keys.fn} / Alt+${keys.letter}): ${text.detail}`;
  return (
    <button
      type="button"
      className="gg-tool gg-listen-skill"
      data-ready={state.ready}
      aria-disabled={!state.ready}
      aria-label={label}
      title={label}
      onMouseDown={keepFocus}
      onClick={() => onUse(id)}
    >
      <span className="gg-listen-skill__fill" style={{ height: `${(state.charge / SKILLS[id].cost) * 100}%` }} aria-hidden="true" />
      <span className="relative flex h-7 w-7 items-center justify-center">
        {id === "sonar" ? <img src={icon} alt="" className="max-h-7 max-w-7" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
      </span>
      <span className="relative font-mono text-[10px] font-bold">
        {keys.letter} · {keys.fn}
      </span>
    </button>
  );
}

function Action({ icon: Icon, label, hint, pressed, onClick }) {
  return (
    <button
      type="button"
      className="gg-tool gg-listen-action"
      aria-pressed={pressed}
      aria-label={`${label} (${hint})`}
      title={`${label} (${hint})`}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

export default function BattleHud({ hud, urls, aiming, onSkill, onStrafe, onJump, onAim, onReload, onInspect }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex w-full items-center gap-2 sm:w-64">
        <img src={urls.avatar} alt={t("Đặc vụ")} className="gg-listen-avatar" />
        <div className="min-w-0 flex-1">
          <Bar label={t("Máu")} value={hud.hp} max={100} tone={hud.hp <= 35 ? "var(--gg-accent)" : "var(--gg-accent-2)"} />
          <Bar label={t("Giáp")} value={hud.armor} max={50} tone="#5aa9ff" />
        </div>
      </div>

      <div className="gg-listen-tools">
        <div className="flex shrink-0 gap-1.5">
          {SKILL_IDS.map((id) => (
            <Skill key={id} id={id} state={hud.skills[id]} icon={urls.sonar} onUse={onSkill} />
          ))}
        </div>

        <p className="font-display shrink-0 text-center leading-none font-bold tabular-nums">
          <span className={`text-3xl ${hud.ammo <= 3 ? "text-gg-danger-text" : ""}`}>{hud.reloading ? "··" : hud.ammo}</span>
          <span className="text-sm text-gg-muted"> / ∞</span>
          <span className="mt-0.5 block text-[10px] tracking-widest text-gg-muted uppercase">
            {hud.reloading ? t("Đang nạp") : `${t("Đạn")} ${MAGAZINE}`}
          </span>
        </p>

        <div className="flex shrink-0 gap-1.5 sm:flex-wrap">
          <Action icon={ArrowBigLeft} label={t("Lách trái")} hint="Alt+A / ←" onClick={() => onStrafe(-1)} />
          <Action icon={ArrowBigRight} label={t("Lách phải")} hint="Alt+D / →" onClick={() => onStrafe(1)} />
          <Action icon={ArrowBigUp} label={t("Nhảy")} hint="Alt+Space" onClick={onJump} />
          <Action icon={Crosshair} label="ADS" hint={t("Chuột phải")} pressed={aiming} onClick={onAim} />
          <Action icon={RefreshCw} label={t("Nạp đạn")} hint="Ctrl+R / Alt+R" onClick={onReload} />
          <button type="button" className="gg-btn-primary px-3 py-2 text-sm" onMouseDown={keepFocus} onClick={onInspect} title="F2">
            <Decks className="h-4 w-4" aria-hidden="true" />
            {t("Múa bài (F2)")}
            <span className="font-mono tabular-nums">{hud.kills}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
