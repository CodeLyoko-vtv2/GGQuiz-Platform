import { Play } from "lucide-react";
import { DIFFICULTY_TEXT, LP_TEXT } from "./labels";
import { fieldLabel } from "../bangbang/labels";
import { DIFFICULTIES, LP_OPTIONS, MAX_CARDS, MIN_CARDS, PIECE_EVERY, PIECES } from "../../../domain/magicDuel/config";
import { foeKeys, seatOptions } from "../../../domain/magicDuel/vocabulary";
import { t } from "../../../i18n";

function Section({ title, children }) {
  return (
    <section className="gg-card p-4" aria-label={title}>
      <h3 className="font-display mb-2 text-lg font-bold uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Choice({ pressed, onClick, name, detail }) {
  return (
    <button type="button" className="gg-tool gg-duel-choice" aria-pressed={pressed} onClick={onClick}>
      <span className="font-display text-base font-bold">{name}</span>
      {detail ? <span className="text-xs text-gg-muted">{detail}</span> : null}
    </button>
  );
}

/** Thiết lập trước ván: cửa của người chơi, điểm gốc và độ khó. */
export default function SetupPanel({ setup, onChange, sourceLanguage, targets, playable, isOwner, onStart, onExit, startRef }) {
  const enough = playable >= MIN_CARDS;
  const foes = foeKeys(targets, setup.seat);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 sm:p-6">
        <Section title={t("Chọn cửa của bạn")}>
          <div className="grid gap-2 sm:grid-cols-3">
            {seatOptions(targets).map((key) => (
              <Choice key={key} pressed={setup.seat === key} onClick={() => onChange({ seat: key })} name={fieldLabel(key, sourceLanguage, targets)} />
            ))}
          </div>
          <p className="mt-2 text-sm text-gg-muted">
            {t("{count} cửa đấu: bạn và {foes} Cửa Máy ({list}).", {
              count: foes.length + 1,
              foes: foes.length,
              list: foes.map((key) => fieldLabel(key, sourceLanguage, targets)).join(", "),
            })}
          </p>
        </Section>

        <Section title={t("Điểm gốc khởi đầu")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {LP_OPTIONS.map((lp) => (
              <Choice key={lp} pressed={setup.lp === lp} onClick={() => onChange({ lp })} name={`${lp} LP`} detail={LP_TEXT[lp].name} />
            ))}
          </div>
        </Section>

        <Section title={t("Độ khó")}>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.keys(DIFFICULTIES).map((id) => (
              <Choice key={id} pressed={setup.difficulty === id} onClick={() => onChange({ difficulty: id })} name={DIFFICULTY_TEXT[id].name} detail={DIFFICULTY_TEXT[id].detail} />
            ))}
          </div>
        </Section>

        <Section title={t("Luật nhanh")}>
          <ul className="list-disc space-y-1 pl-5 text-sm text-gg-muted">
            <li>{t("Cửa Máy đánh đề trước; bạn đánh lá khớp trước khi hết giờ đọc.")}</li>
            <li>{t("Sai hoặc hết giờ: mất điểm gốc và bị phạt thêm 1 lá.")}</li>
            <li>{t("Đánh đúng thật nhanh hoặc theo chuỗi để nhận quái thú trợ chiến.")}</li>
            <li>{t("Cứ {every} lá đúng liên tiếp mở 1 mảnh phong ấn; đủ {total} mảnh là thắng ngay.", { every: PIECE_EVERY, total: PIECES })}</li>
            <li>{t("Thắng khi đánh hết bài; thua khi điểm gốc về 0. Mỗi ván tối đa {count} thẻ.", { count: MAX_CARDS })}</li>
          </ul>
        </Section>

        {!enough ? (
          <p role="alert" className="text-center text-sm font-bold text-gg-danger-text">
            {t("Cần ít nhất {min} thẻ có đủ mặt bài cho cửa này, hiện có {count}.", { min: MIN_CARDS, count: playable })}{" "}
            {isOwner ? t("Hãy thêm thẻ hoặc đổi lựa chọn.") : t("Hãy đổi lựa chọn hoặc chọn bộ thẻ khác.")}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-center gap-3 border-t border-gg-border bg-gg-bg px-4 py-3 sm:-mx-6">
          <button ref={startRef} type="button" className="gg-btn-primary px-10 py-3 text-lg" disabled={!enough} onClick={onStart}>
            <Play className="h-5 w-5" aria-hidden="true" />
            {t("Khai cuộc")}
          </button>
          <button type="button" className="gg-btn px-5 py-3" onClick={onExit}>
            {t("Quay về bộ thẻ")}
          </button>
        </div>
      </div>
    </div>
  );
}
