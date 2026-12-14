import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, MessageSquare, Phone, X, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { buyCompanion, companionAction, fuseCompanions } from "../../api/progressApi";
import { useCompanions } from "../../context/CompanionContext";
import { useUserSettings } from "../../context/UserSettingsContext";
import {
  DOMAINS,
  MAX_LEVEL,
  MAX_STARS,
  OVERCHARGE,
  SPECIES,
  companionArt,
  levelsCost,
} from "../../domain/companions";
import useNow from "../../hooks/useNow";
import { clockLabel } from "../../utils/countdown";
import { playFx } from "../../utils/fxSounds";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";
import QuotaMeter from "./QuotaMeter";
import CompanionArt from "./CompanionArt";
import CompanionStage from "./CompanionStage";
import FusionTab from "./FusionTab";
import HatchTab from "./HatchTab";
import Stars from "./Stars";

const TABS = [
  { id: "level", get label() { return t("Tăng cấp"); } },
  { id: "star", get label() { return t("Tăng sao"); } },
  { id: "power", get label() { return t("Cường hóa"); } },
  { id: "fusion", get label() { return t("Dung hợp"); } },
];
const FUSION_MS = 1900;
const SECTIONS = [
  { id: "pets", get label() { return t("Trợ thủ"); } },
  { id: "hatch", get label() { return t("Ấp Trứng"); } },
];

function Price({ children }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono">
      <Coin className="h-4 w-4" /> {children.toLocaleString(intlLocale())}
    </span>
  );
}

/** Nguyên liệu xoáy vào tâm, tụ thành quả cầu rồi nổ. */
function FusionShow({ parts }) {
  return (
    <div className="gg-fusion" aria-hidden="true">
      {parts.map((part, index) => (
        <span key={part.id} className="gg-fusion__part" style={{ "--angle": `${(360 / parts.length) * index}deg` }}>
          <CompanionArt art={companionArt(part)} className="h-20 w-32" />
        </span>
      ))}
      <span className="gg-fusion__orb" />
      <span className="gg-fusion__burst" />
    </div>
  );
}

/** Popup quản lý trợ thủ linh thú: chi tiết và nâng cấp bên trái, danh sách bên phải. */
function CompanionHub({ onChat, onTalk }) {
  const { data, setData, reload, hubOpen, hubTab, closeHub } = useCompanions();
  const { refreshUser } = useUserSettings();
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState("level");
  const [section, setSection] = useState("pets");
  const [effect, setEffect] = useState("");
  const [busy, setBusy] = useState(false);
  const [fusing, setFusing] = useState(null);
  const now = useNow(1000, hubOpen);

  useEffect(() => {
    if (!hubOpen) return undefined;
    reload();
    const onKey = (event) => {
      if (event.key === "Escape") closeHub();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hubOpen, reload, closeHub]);

  // Mỗi lần mở bảng thì vào đúng thẻ nơi gọi yêu cầu
  useEffect(() => {
    if (hubOpen) setSection(hubTab === "hatch" ? "hatch" : "pets");
  }, [hubOpen, hubTab]);

  if (!hubOpen) return null;

  const companions = data?.companions || [];
  const shop = data?.shop || [];
  const ggCoin = data?.ggCoin ?? 0;
  // Khóa chọn: số là trợ thủ đang sở hữu, chuỗi là mã loài trong cửa hàng
  const selected =
    companions.find((item) => item.id === selectedId) ||
    shop.find((item) => item.species === selectedId) ||
    companions.find((item) => item.isActive) ||
    companions[0];
  const owned = Boolean(selected?.id);
  const chargedLeft = selected?.overchargeExpiresAt ? Date.parse(selected.overchargeExpiresAt) - now : 0;

  /** Gọi máy chủ rồi chạy hiệu ứng; lỗi thì chỉ báo, không đổi gì. */
  const run = async (request, fx) => {
    if (busy) return null;
    setBusy(true);
    try {
      const next = await request();
      setData(next);
      setEffect(fx.effect);
      playFx(fx.sound);
      refreshUser();
      return next;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const SUMMON = { effect: "summon", sound: "summon" };

  const activate = (companion) => {
    if (companion.isActive) return;
    setSelectedId(companion.id);
    run(() => companionAction(companion.id, "activate"), SUMMON);
  };

  const buy = async () => {
    const next = await run(() => buyCompanion(selected.species), SUMMON);
    const bought = next?.companions.find((item) => item.species === selected.species);
    if (bought) setSelectedId(bought.id);
  };

  const fuse = async (ids) => {
    if (busy) return;
    const parts = companions.filter((item) => ids.includes(item.id));
    setBusy(true);
    try {
      const next = await fuseCompanions(ids);
      setFusing(parts);
      playFx("fusion");
      window.setTimeout(() => {
        setData(next);
        setSelectedId(next.fusedId);
        setFusing(null);
        setEffect("summon");
        setTab("level");
        setBusy(false);
      }, FUSION_MS);
      refreshUser();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setBusy(false);
    }
  };

  const panel = () => {
    if (tab === "fusion") return <FusionTab companions={companions} ggCoin={ggCoin} busy={busy} onFuse={fuse} />;

    if (tab === "level") {
      const times = Math.min(10, MAX_LEVEL - selected.level);
      const bulk = levelsCost(selected.level, 10);
      const levelUp = (count) =>
        run(() => companionAction(selected.id, "level", { times: count }), { effect: "levelup", sound: "levelup" });
      return (
        <div className="space-y-3">
          <p className="text-sm text-gg-muted">{t("Cấp càng cao, trợ thủ giải thích càng sâu và chuyên môn hơn.")}</p>
          <div className="gg-quota gg-quota--level">
            <span style={{ width: `${(selected.level / MAX_LEVEL) * 100}%` }} />
          </div>
          {selected.level >= MAX_LEVEL ? (
            <p className="text-sm font-bold text-gg-text">{t("Đã đạt cấp tối đa.")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || ggCoin < selected.nextLevelCost}
                onClick={() => levelUp(1)}
                className="gg-btn-primary gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
              >
                {t("Lên 1 cấp")} <Price>{selected.nextLevelCost}</Price>
              </button>
              {times > 1 ? (
                <button
                  type="button"
                  disabled={busy || ggCoin < bulk}
                  onClick={() => levelUp(10)}
                  className="gg-btn gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
                >
                  {t("Lên {times} cấp", { times })} <Price>{bulk}</Price>
                </button>
              ) : null}
            </div>
          )}
        </div>
      );
    }

    if (tab === "star") {
      return (
        <div className="space-y-3">
          <p className="text-sm text-gg-muted">{t("Mỗi sao thêm 10 lượt hỏi mỗi ngày và 50 lượt mỗi tuần.")}</p>
          <Stars count={selected.stars} />
          {selected.stars >= MAX_STARS ? (
            <p className="text-sm font-bold text-gg-text">{t("Đã đạt số sao tối đa.")}</p>
          ) : (
            <button
              type="button"
              disabled={busy || ggCoin < selected.nextStarCost}
              onClick={() => run(() => companionAction(selected.id, "star"), { effect: "starup", sound: "starup" })}
              className="gg-btn-primary gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
            >
              {t("Tăng sao")} <Price>{selected.nextStarCost}</Price>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <p className="text-sm text-gg-muted">
          {t("Quá tải năng lượng: đạt cấp tối đa và hỏi không giới hạn trong thời gian của gói.")}
        </p>
        {chargedLeft > 0 ? (
          <p className="gg-countdown" role="timer">
            <Zap className="h-5 w-5" /> {clockLabel(chargedLeft)}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {OVERCHARGE.map((pack) => (
            <button
              key={pack.id}
              type="button"
              disabled={busy || ggCoin < pack.price}
              onClick={() =>
                run(() => companionAction(selected.id, "overcharge", { pack: pack.id }), {
                  effect: "power",
                  sound: "powersurge",
                })
              }
              className="gg-btn gap-2 px-4 py-2.5 text-sm disabled:opacity-50"
            >
              {t(pack.label)} <Price>{pack.price}</Price>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6" onClick={closeHub}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-hub-title"
        className="gg-dialog flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-gg-border px-5 py-3">
          <h2 id="gg-hub-title" className="flex-1 text-lg font-bold text-gg-text uppercase">
            {t("Trợ thủ linh thú")}
          </h2>
          <span className="text-sm font-bold text-gg-text">
            <Price>{ggCoin}</Price>
          </span>
          <button type="button" onClick={closeHub} aria-label={t("Đóng")} className="gg-tool p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div role="tablist" aria-label={t("Trợ thủ linh thú")} className="flex gap-1 border-b border-gg-border px-4">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={section === item.id}
              onClick={() => setSection(item.id)}
              className={`border-b-2 px-3 py-2 font-display text-sm font-bold uppercase ${
                section === item.id ? "border-gg-accent text-gg-text" : "border-transparent text-gg-muted hover:text-gg-text"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {section === "hatch" ? (
          <HatchTab
            onHatched={() => {
              reload();
              refreshUser();
            }}
            onLeave={closeHub}
          />
        ) : !selected ? (
          <div className="p-10">
            <ThematicLoader label={t("Đang tải...")} />
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:overflow-hidden">
            <div className="space-y-4 p-4 md:overflow-y-auto">
              <div className="relative">
                {owned ? (
                  <CompanionStage
                    companion={selected}
                    effect={effect}
                    onEffectEnd={() => setEffect("")}
                    charged={chargedLeft > 0}
                  />
                ) : (
                  <div className="gg-fxstage" data-art={SPECIES[selected.species]?.art} data-locked="">
                    <span className="gg-fxstage__floor" />
                    <CompanionArt art={SPECIES[selected.species]?.art} className="gg-fxstage__body" />
                  </div>
                )}
                {fusing ? <FusionShow parts={fusing} /> : null}
              </div>

              <div>
                <p className="font-display text-2xl font-bold text-gg-text">{selected.name}</p>
                {selected.domains.map((id) => (
                  <p key={id} className="mt-1 text-sm text-gg-muted">
                    <strong className="text-gg-text">{t(DOMAINS[id].title)}.</strong> {t(DOMAINS[id].detail)}
                  </p>
                ))}
              </div>

              {owned ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="gg-cut-sm bg-gg-accent px-2 py-0.5 font-mono text-sm font-bold text-gg-on-accent">
                      LV {selected.effectiveLevel}
                    </span>
                    <Stars count={selected.stars} />
                  </div>
                  {selected.unlimited ? (
                    <p className="text-sm font-bold text-gg-text">{t("Đang hỏi không giới hạn.")}</p>
                  ) : (
                    <div className="space-y-2">
                      <QuotaMeter label={t("Lượt hỏi hôm nay")} used={selected.usage.today} limit={selected.limits.day} />
                      <QuotaMeter label={t("Lượt hỏi tuần này")} used={selected.usage.week} limit={selected.limits.week} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {selected.isActive ? (
                      <>
                        <span className="gg-active-badge">{t("CHỦ CHIẾN")}</span>
                        <button type="button" onClick={onChat} className="gg-btn-primary gap-2 px-4 py-2 text-sm">
                          <MessageSquare className="h-4 w-4" /> {t("Trò chuyện")}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => activate(selected)}
                        className="gg-btn px-4 py-2 text-sm"
                      >
                        {t("Làm chủ chiến")}
                      </button>
                    )}
                    <button type="button" onClick={() => onTalk(selected.id)} className="gg-btn gap-2 px-4 py-2 text-sm">
                      <Phone className="h-4 w-4" /> {t("Luyện hội thoại")}
                    </button>
                  </div>

                  <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-gg-border">
                    {TABS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === item.id}
                        onClick={() => setTab(item.id)}
                        className={`shrink-0 border-b-2 px-3 py-2 text-sm font-bold ${
                          tab === item.id
                            ? "border-gg-accent text-gg-text"
                            : "border-transparent text-gg-muted hover:text-gg-text"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div role="tabpanel">{panel()}</div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || ggCoin < selected.price}
                      onClick={buy}
                      className="gg-btn-primary gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
                    >
                      {t("Chiêu mộ")} <Price>{selected.price}</Price>
                    </button>
                    <button type="button" disabled className="gg-btn gap-2 px-4 py-2.5 text-sm opacity-50">
                      <Lock className="h-4 w-4" /> {t("Luyện hội thoại")}
                    </button>
                  </div>
                  <p className="text-xs text-gg-muted">
                    {t("Chiêu mộ trợ thủ này hoặc ấp trứng để mở luyện hội thoại cùng nó.")}{" "}
                    <button type="button" onClick={() => setSection("hatch")} className="font-bold text-gg-accent-text underline">
                      {t("Ấp Trứng")}
                    </button>
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-gg-border p-4 md:overflow-y-auto md:border-t-0 md:border-l">
              <p className="mb-3 text-xs text-gg-muted">{t("Bấm một lần để xem, bấm đúp để làm chủ chiến.")}</p>
              <ul className="grid grid-cols-2 gap-3">
                {companions.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={selected.id === item.id}
                      onClick={() => setSelectedId(item.id)}
                      onDoubleClick={() => activate(item)}
                      className="gg-pet"
                    >
                      {item.isActive ? <span className="gg-pet__badge">{t("CHỦ CHIẾN")}</span> : null}
                      <CompanionArt art={companionArt(item)} className="h-20 w-full" />
                      <span className="text-sm font-bold text-gg-text">{item.name}</span>
                      <span className="font-mono text-xs text-gg-muted">
                        LV {item.effectiveLevel} · {item.stars}/{MAX_STARS}★
                      </span>
                    </button>
                  </li>
                ))}
                {shop.map((item) => (
                  <li key={item.species}>
                    <button
                      type="button"
                      aria-pressed={selectedId === item.species}
                      onClick={() => setSelectedId(item.species)}
                      className="gg-pet"
                      data-locked=""
                    >
                      <CompanionArt art={SPECIES[item.species]?.art} className="h-20 w-full" />
                      <span className="text-sm font-bold text-gg-text">{item.name}</span>
                      <span className="text-xs text-gg-muted">
                        <Price>{item.price}</Price>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default CompanionHub;
