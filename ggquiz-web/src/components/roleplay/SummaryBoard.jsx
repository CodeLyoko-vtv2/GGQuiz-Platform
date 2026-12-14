import { useState } from "react";
import { Link } from "react-router-dom";
import { Save } from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";

function Stat({ label, value }) {
  return (
    <div className="gg-card p-3 text-center">
      <p className="font-mono text-xl font-bold text-gg-text">{value}</p>
      <p className="text-xs text-gg-muted">{label}</p>
    </div>
  );
}

/** Tổng kết buổi luyện: điểm phản xạ, lỗi đã sửa và các mục lưu thành bộ thẻ. */
function SummaryBoard({ talk, deckTitle, onClose }) {
  const { result } = talk;
  const { summary, reward, rewardLimitReached, savedSetId } = result;
  const [chosen, setChosen] = useState(() => new Set(summary.items.map((item) => item.id)));
  const [saving, setSaving] = useState(false);

  const toggle = (id) =>
    setChosen((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      await talk.saveDeck([...chosen], deckTitle);
      toast.success(t("Đã lưu thành bộ thẻ riêng tư."));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="gg-rp-summary">
      <div className="gg-hero gg-ornate flex flex-wrap items-center gap-5 p-5">
        <div className="gg-rp-score" style={{ "--score": summary.score }}>
          <span>{summary.score}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="gg-hero__eyebrow">{t("Tổng kết buổi luyện")}</p>
          <h3 className="text-xl font-extrabold">{t("Điểm phản xạ {score}/100", { score: summary.score })}</h3>
          <p className="gg-hero__muted text-sm">{t("Hoàn thành {percent}% tình huống", { percent: summary.completion })}</p>
          {reward ? (
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold">
              +{reward.xp} XP · +{reward.coin} <Coin className="h-4 w-4" />
            </p>
          ) : null}
          {rewardLimitReached ? <p className="gg-hero__muted mt-1 text-sm">{t("Bạn đã nhận đủ thưởng hội thoại hôm nay.")}</p> : null}
          {!summary.counted ? (
            <p className="gg-hero__muted mt-1 text-sm">
              {t("Nói ít nhất {count} câu khác nhau để buổi luyện được tính thưởng.", { count: summary.minTurns })}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label={t("Lượt nói")} value={summary.turns} />
        <Stat label={t("Câu chuẩn ngay")} value={summary.greatTurns} />
        <Stat label={t("Phản xạ trung bình")} value={t("{seconds} giây", { seconds: summary.averageWaitSeconds })} />
      </div>

      <section className="space-y-2">
        <h4 className="text-sm font-bold text-gg-text uppercase">{t("Ngữ pháp và từ vựng đã sửa")}</h4>
        {summary.corrections.length ? (
          summary.corrections.map((item, index) => (
            <div key={index} className="gg-card space-y-1 p-3 text-sm">
              <p className="break-words text-gg-muted">{item.said}</p>
              {item.suggestion ? <p className="font-semibold break-words text-gg-text">{item.suggestion}</p> : null}
              {item.issues.map((issue, at) => (
                <p key={at} className="text-xs break-words text-gg-muted">
                  • {issue.fix ? <strong className="text-gg-text">{issue.fix}: </strong> : null}
                  {issue.explanation}
                </p>
              ))}
            </div>
          ))
        ) : (
          <p className="text-sm text-gg-muted">{t("Không có lỗi nào cần sửa.")}</p>
        )}
      </section>

      {summary.items.length ? (
        <section className="space-y-2">
          <h4 className="text-sm font-bold text-gg-text uppercase">{t("Từ vựng và câu chuẩn nên nhớ")}</h4>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {summary.items.map((item) => (
              <li key={item.id}>
                <label className="gg-card flex h-full cursor-pointer items-start gap-2 p-3 text-sm">
                  <input type="checkbox" checked={chosen.has(item.id)} onChange={() => toggle(item.id)} disabled={Boolean(savedSetId)} className="mt-1 accent-(--gg-accent)" />
                  <span className="min-w-0">
                    <span className="block font-semibold break-words text-gg-text">{item.term}</span>
                    <span className="block text-xs break-words text-gg-muted">{item.meaning}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        {savedSetId ? (
          <Link to={`/set/${savedSetId}`} onClick={onClose} className="gg-btn-primary px-4 py-2.5 text-sm">
            {t("Mở bộ thẻ vừa lưu")}
          </Link>
        ) : summary.items.length ? (
          <button type="button" onClick={save} disabled={saving || !chosen.size} className="gg-btn-primary gap-2 px-4 py-2.5 text-sm disabled:opacity-50">
            {saving ? <ThematicLoader size="inline" /> : <Save className="h-4 w-4" />}
            {t("Lưu thành bộ Thẻ bài ma thuật")}
          </button>
        ) : null}
        <button type="button" onClick={talk.restart} className="gg-btn px-4 py-2.5 text-sm">
          {t("Luyện tiếp")}
        </button>
        <button type="button" onClick={onClose} className="gg-btn px-4 py-2.5 text-sm">
          {t("Đóng")}
        </button>
      </div>
    </div>
  );
}

export default SummaryBoard;
