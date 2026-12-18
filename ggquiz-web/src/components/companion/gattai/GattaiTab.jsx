import { useState } from "react";
import { Shuffle, Unlink, X } from "lucide-react";
import { FUSION, SPECIES, companionArt, isGattai } from "../../../domain/companions";
import { GATTAI_SLOTS, RESONANCE, assignSlot, autoFill, gattaiName, isComplete, nextEmptySlot } from "../../../domain/gattai";
import { t } from "../../../i18n";
import { SLOT_LABELS, SLOT_ROLES } from "./slotLabels";
import Coin from "../../rewards/Coin";
import CompanionArt from "../CompanionArt";
import GattaiRobot from "./GattaiRobot";


const percent = (factor) => `+${Math.round((factor - 1) * 100)}%`;

function Perks() {
  return (
    <ul className="gg-gattai-perks">
      <li>{t("Kế thừa toàn bộ chuyên môn của cả 5 Siêu thú")}</li>
      <li>{t("Thưởng học tập: {xp} XP, {coin} GGCoin", { xp: percent(RESONANCE.xp), coin: percent(RESONANCE.coin) })}</li>
      <li>{t("Năng lượng trò chuyện: dung lượng {capacity} tổng của 5 thành phần, hồi nhanh gấp {regen} lần", { capacity: percent(RESONANCE.capacity), regen: RESONANCE.regen })}</li>
    </ul>
  );
}

/** Dạng hợp thể đang chọn: thành phần ở từng vị trí và nút Tách rời. */
function SeparatePanel({ companion, busy, onSeparate }) {
  const [confirming, setConfirming] = useState(false);
  const legacy = !isGattai(companion);
  return (
    <div className="space-y-3">
      {legacy ? (
        <p className="text-sm text-gg-muted">
          {t("Đây là dạng hợp thể cũ. Tách rời sẽ trả lại từng Siêu thú đã gộp (cùng cấp và số sao của dạng hợp thể) để bạn lắp ráp lại theo chuẩn Gattai 5 vị trí.")}
        </p>
      ) : (
        <>
          <ol className="gg-gattai-slots" aria-label={t("Thành phần hợp thể")}>
            {GATTAI_SLOTS.map((slot) => {
              const part = companion.gattai?.[slot];
              return (
                <li key={slot} className="gg-gattai-slot" data-filled={part ? "" : undefined}>
                  <span className="gg-gattai-slot__label">{t(SLOT_LABELS[slot])}</span>
                  {part ? (
                    <>
                      <CompanionArt art={companionArt(part)} companion={part} className="h-10 w-16" />
                      <span className="truncate text-xs font-bold text-gg-text">{SPECIES[part.species]?.name}</span>
                      <span className="font-mono text-[11px] text-gg-muted">
                        LV {part.level} · {part.stars}★
                      </span>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ol>
          <Perks />
        </>
      )}
      {confirming ? (
        <div className="gg-gattai-confirm" role="alertdialog" aria-label={t("Tách rời")}>
          <p className="text-sm text-gg-text">
            {t("Tách rời {name}? Cả 5 Siêu thú trở lại trạng thái riêng như trước khi hợp thể. Cấp, sao đã nâng cho dạng hợp thể không chuyển sang thành phần; thời gian Cường hóa còn lại chuyển cho Siêu thú ở vị trí Đầu.", { name: companion.name })}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => onSeparate(companion)} className="gg-btn-primary gap-2 px-4 py-2 text-sm">
              <Unlink className="h-4 w-4" /> {t("Tách rời")}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="gg-btn px-4 py-2 text-sm">
              {t("Hủy")}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="gg-btn gap-2 px-4 py-2.5 text-sm">
          <Unlink className="h-4 w-4" /> {t("Tách rời")}
        </button>
      )}
    </div>
  );
}

/**
 * Hợp thể (Gattai): chọn đúng 5 Siêu thú đang đứng riêng cho 5 vị trí Đầu, Tay phải, Tay trái, Chân phải,
 * Chân trái. Bấm một vị trí để chọn nó, rồi bấm Siêu thú bên dưới để lắp vào (đã ở vị trí khác thì đổi chỗ).
 */
function GattaiTab({ companions, selected, ggCoin, busy, onFuse, onSeparate }) {
  const [slots, setSlots] = useState({});
  const [focus, setFocus] = useState("head");

  if (selected?.species === "fusion") return <SeparatePanel companion={selected} busy={busy} onSeparate={onSeparate} />;

  const singles = companions.filter((item) => item.species !== "fusion");
  const byId = new Map(singles.map((item) => [item.id, item]));
  // Bỏ các lựa chọn không còn (vừa tách, vừa hợp thể ở thẻ khác...)
  const current = Object.fromEntries(GATTAI_SLOTS.map((slot) => [slot, byId.has(slots[slot]) ? slots[slot] : null]));
  const species = GATTAI_SLOTS.map((slot) => byId.get(current[slot])?.species || null);
  const complete = isComplete(current);
  const name = gattaiName(species.filter(Boolean).map((id) => SPECIES[id]?.name || id));

  if (singles.length < FUSION.parts) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-gg-muted">
          {t("Hợp thể cần đúng {count} Siêu thú đứng riêng cho 5 vị trí. Bạn đang có {have}. Hãy chiêu mộ hoặc ấp trứng thêm.", { count: FUSION.parts, have: singles.length })}
        </p>
        <Perks />
      </div>
    );
  }

  const place = (id) => {
    const slot = focus || nextEmptySlot(current) || "head";
    const next = assignSlot(current, slot, id);
    setSlots(next);
    setFocus(nextEmptySlot(next));
  };
  const clear = (slot) => {
    setSlots({ ...current, [slot]: null });
    setFocus(slot);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-gg-muted">
        {t("Chọn đúng 5 Siêu thú cho 5 vị trí lắp ghép. Tên chiến thần ghép từ chữ đầu trong tên của cả 5 theo thứ tự vị trí.")}
      </p>
      <div className="gg-gattai-bay">
        <GattaiRobot species={species} ghost className="gg-gattai-bay__robot" />
        <p className="gg-gattai-bay__name" aria-live="polite">
          {species.some(Boolean) ? name : t("Chưa lắp Siêu thú nào")}
        </p>
      </div>
      <ol className="gg-gattai-slots" aria-label={t("Vị trí lắp ghép")}>
        {GATTAI_SLOTS.map((slot) => {
          const part = byId.get(current[slot]);
          return (
            <li key={slot} className="gg-gattai-slot" data-filled={part ? "" : undefined}>
              <button
                type="button"
                aria-pressed={focus === slot}
                onClick={() => setFocus(slot)}
                className="gg-gattai-slot__pick"
                title={t(SLOT_ROLES[slot])}
              >
                <span className="gg-gattai-slot__label">{t(SLOT_LABELS[slot])}</span>
                {part ? (
                  <>
                    <CompanionArt art={companionArt(part)} companion={part} className="h-10 w-16" />
                    <span className="line-clamp-2 w-full text-[11px] leading-tight font-bold text-gg-text" title={part.name}>
                      {part.name}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-gg-muted">{t(SLOT_ROLES[slot])}</span>
                )}
              </button>
              {part ? (
                <button type="button" onClick={() => clear(slot)} className="gg-gattai-slot__clear" aria-label={t("Tháo khỏi {slot}", { slot: t(SLOT_LABELS[slot]) })}>
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-gg-muted">
            {focus ? t("Lắp vào: {slot}", { slot: t(SLOT_LABELS[focus]) }) : t("Đã đủ 5 vị trí")}
          </p>
          <button
            type="button"
            onClick={() => {
              const next = autoFill(current, singles.map((item) => item.id));
              setSlots(next);
              setFocus(nextEmptySlot(next));
            }}
            className="gg-tool gap-1 px-2 py-1 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" /> {t("Lắp nhanh")}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {singles.map((item) => {
            const at = GATTAI_SLOTS.find((slot) => current[slot] === item.id);
            return (
              <button key={item.id} type="button" aria-pressed={Boolean(at)} onClick={() => place(item.id)} className="gg-fuse-pick">
                <CompanionArt art={companionArt(item)} companion={item} className="h-12 w-20" />
                <span className="text-xs font-bold">{item.name}</span>
                {at ? <span className="gg-fuse-pick__slot">{t(SLOT_LABELS[at])}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      <Perks />
      <button
        type="button"
        disabled={busy || !complete || ggCoin < FUSION.price}
        onClick={() => onFuse(current)}
        className="gg-btn-primary gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
      >
        {t("Hợp thể")} <Coin className="h-4 w-4" /> {FUSION.price}
      </button>
    </div>
  );
}

export default GattaiTab;
