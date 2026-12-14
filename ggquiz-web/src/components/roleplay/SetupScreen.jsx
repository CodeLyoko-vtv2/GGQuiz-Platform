import { useState } from "react";
import { Lock, Phone } from "lucide-react";
import { companionArt, DOMAINS } from "../../domain/companions";
import { GROUP_NAMES, LANGUAGE_NAMES, LEVEL_NAMES, SCENARIO_NAMES, STORAGE } from "../../domain/roleplay";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import CompanionArt from "../companion/CompanionArt";
import QuotaMeter from "../companion/QuotaMeter";

const lastChoice = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.setup)) || {};
  } catch {
    return {};
  }
};

const requirement = ({ requires }) =>
  requires.level ? t("Cần cấp {level}", { level: requires.level }) : t("Cần {stars} sao", { stars: requires.stars });

function Segments({ label, options, value, onChange }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-bold text-gg-muted uppercase">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map((option) => (
          <button key={option.id} type="button" data-active={value === option.id || undefined} aria-pressed={value === option.id} onClick={() => onChange(option.id)} className="gg-seg px-3 py-1.5 text-sm">
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Một màn thiết lập: trợ thủ, ngôn ngữ, mức thử thách và tình huống. */
function SetupScreen({ talk }) {
  const { setup, companion, companions, busy } = talk;
  const [saved] = useState(lastChoice);
  const [picked, setPicked] = useState({});
  const [customScenario, setCustomScenario] = useState("");

  if (!setup || !companion) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        {talk.setupError ? <p className="text-sm font-semibold text-gg-danger-text">{talk.setupError}</p> : <ThematicLoader />}
      </div>
    );
  }

  const trackId = picked.track || saved.track;
  const track = setup.tracks.find((item) => item.id === trackId) || setup.tracks[0];
  const has = (list, id) => (list.includes(id) ? id : null);
  const languageIds = track.languages.map((item) => item.id);
  const language = has(languageIds, picked.language) || has(languageIds, saved.language) || languageIds[0];
  const explain = has(track.explain, picked.explain) || has(track.explain, saved.explainLanguage) || "vi";
  const level = picked.level || (setup.levels.includes(saved.level) ? saved.level : "basic");
  const usable = (item) => item && !item.locked && (!item.needsDeck || setup.deck);
  const find = (id) => track.scenarios.find((item) => item.id === id);
  const scenario =
    [picked.scenario, setup.deck ? "deck" : null, saved.scenarioId].map(find).find(usable) || track.scenarios.find(usable);
  const bilingual = track.languages.find((item) => item.id === language)?.bilingual;
  const exhausted = !companion.unlimited && (companion.usage.today >= companion.limits.day || companion.usage.week >= companion.limits.week);
  const needsText = scenario?.needsText && !customScenario.trim();
  const pick = (name) => (value) => setPicked((previous) => ({ ...previous, [name]: value }));

  const groups = [...new Set(track.scenarios.map((item) => item.group))];
  // Bộ thẻ đứng đầu khi phòng được mở từ trang bộ thẻ
  if (setup.deck) groups.sort((a, b) => Number(b === "deck") - Number(a === "deck"));

  const start = () => {
    const choice = { track: track.id, language, explainLanguage: explain, level, scenarioId: scenario.id };
    try {
      localStorage.setItem(STORAGE.setup, JSON.stringify(choice));
    } catch {
      // Lần sau chọn lại từ đầu
    }
    talk.start({ ...choice, customScenario: scenario.needsText ? customScenario.trim() : undefined });
  };

  return (
    <div className="gg-rp-setup">
      <aside className="space-y-3 md:sticky md:top-0 md:self-start">
        <div className="gg-card flex items-center gap-3 p-4 md:flex-col md:text-center">
          <CompanionArt art={companionArt(companion)} className="h-20 w-28 shrink-0 md:h-32 md:w-44" />
          <div className="min-w-0 flex-1 md:w-full">
            <p className="truncate font-display text-base font-bold text-gg-text uppercase">{companion.name}</p>
            <p className="mb-2 text-xs text-gg-muted">
              {t("Cấp {level}", { level: companion.effectiveLevel })} · {t("{stars} sao", { stars: companion.stars })}
            </p>
            {companion.unlimited ? (
              <p className="text-xs font-bold text-gg-accent-2-text">{t("Đang cường hóa: không giới hạn lượt hỏi")}</p>
            ) : (
              <div className="space-y-1.5">
                <QuotaMeter label={t("Lượt hỏi hôm nay")} used={companion.usage.today} limit={companion.limits.day} />
                <QuotaMeter label={t("Lượt hỏi tuần này")} used={companion.usage.week} limit={companion.limits.week} />
              </div>
            )}
          </div>
        </div>
        {companions.length > 1 ? (
          <Segments
            label={t("Đổi trợ thủ")}
            options={companions.map((item) => ({ id: item.id, label: item.name }))}
            value={companion.id}
            onChange={(id) => {
              setPicked({});
              talk.chooseCompanion(id);
            }}
          />
        ) : null}
      </aside>

      <div className="min-w-0 space-y-4">
        {setup.tracks.length > 1 ? (
          <Segments label={t("Chuyên môn")} options={setup.tracks.map((item) => ({ id: item.id, label: t(DOMAINS[item.id].title) }))} value={track.id} onChange={pick("track")} />
        ) : null}
        <Segments label={t("Ngôn ngữ luyện tập")} options={languageIds.map((id) => ({ id, label: t(LANGUAGE_NAMES[id]) }))} value={language} onChange={pick("language")} />
        {bilingual ? null : (
          <Segments label={t("Ngôn ngữ giải thích")} options={track.explain.map((id) => ({ id, label: t(LANGUAGE_NAMES[id]) }))} value={explain} onChange={pick("explain")} />
        )}
        <Segments label={t("Mức thử thách")} options={setup.levels.map((id) => ({ id, label: t(LEVEL_NAMES[id]) }))} value={level} onChange={pick("level")} />

        <div className="space-y-3">
          <p className="text-xs font-bold text-gg-muted uppercase">{t("Tình huống")}</p>
          {groups.map((group) => (
            <div key={group}>
              <p className="mb-1.5 text-sm font-bold text-gg-text">{t(GROUP_NAMES[group])}</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {track.scenarios
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <button key={item.id} type="button" disabled={!usable(item)} aria-pressed={scenario?.id === item.id} onClick={() => pick("scenario")(item.id)} className="gg-rp-scenario">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold break-words">{t(SCENARIO_NAMES[item.id])}</span>
                        {item.needsDeck ? (
                          <span className="block text-xs break-words text-gg-muted">
                            {setup.deck ? setup.deck.title : t("Mở từ trang một bộ thẻ để luyện")}
                          </span>
                        ) : null}
                        {item.locked ? <span className="block text-xs text-gg-muted">{requirement(item)}</span> : null}
                      </span>
                      {item.locked ? <Lock className="h-4 w-4 shrink-0" /> : null}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {scenario?.needsText ? (
            <textarea
              value={customScenario}
              onChange={(event) => setCustomScenario(event.target.value)}
              maxLength={setup.customLimit}
              rows={3}
              autoFocus
              placeholder={t("Ví dụ: mình muốn tập hỏi thuê phòng trọ gần trường")}
              aria-label={t("Mô tả tình huống")}
              className="gg-rp-input"
            />
          ) : null}
        </div>

        <div className="gg-rp-start">
          {talk.notice ? <p className="text-sm font-semibold text-gg-danger-text">{talk.notice.text}</p> : null}
          {exhausted ? <p className="text-sm font-semibold text-gg-danger-text">{t("Trợ thủ đã hết lượt hỏi. Hãy nâng sao, cường hóa hoặc quay lại sau.")}</p> : null}
          <button type="button" onClick={start} disabled={Boolean(busy) || !scenario || needsText || exhausted} className="gg-btn-primary w-full gap-2 px-5 py-3 text-base disabled:opacity-50">
            {busy === "start" ? <ThematicLoader size="inline" /> : <Phone className="h-5 w-5" />}
            {busy === "start" ? t("Đang kết nối...") : t("Bắt đầu cuộc gọi")}
          </button>
          <p className="text-center text-xs text-gg-muted">{t("Mỗi lần trợ thủ trả lời dùng 1 lượt hỏi.")}</p>
        </div>
      </div>
    </div>
  );
}

export default SetupScreen;
