// Màn triệu hồi toàn cảnh; trận đấu đứng lại cho tới khi người chơi bấm, chạm hoặc nhấn Space / Enter.
import ContinueHint from "./ContinueHint";
import MonsterCard from "./MonsterCard";
import { MONSTER_TEXT } from "./labels";
import { MONSTERS } from "./monsters";
import { t } from "../../../i18n";

const HEADLINE = {
  summon: (name) => t("{name} được triệu hồi!", { name }),
  support: (name) => t("{name} trợ chiến!", { name }),
  attack: (name) => t("{name} tấn công!", { name }),
  seal: () => t("Phong ấn hoàn tất!"),
};

export default function CutIn({ cut, onSkip }) {
  const monster = MONSTERS[cut.id];
  const text = MONSTER_TEXT[cut.id];
  return (
    <button key={cut.key} type="button" className="gg-duel-cut" data-kind={cut.kind} style={{ "--monster": monster.color }} onClick={onSkip}>
      <span className="gg-duel-cut__band" aria-hidden="true" />
      <span className="gg-duel-cut__card">
        <MonsterCard id={cut.id} />
      </span>
      <span className="gg-duel-cut__text" role="status">
        <span className="gg-duel-cut__headline">{HEADLINE[cut.kind](text.name)}</span>
        <span className="gg-duel-cut__ability">{text.ability}</span>
        {cut.notes?.length ? (
          <span className="gg-duel-cut__notes">
            {cut.notes.map((line) => (
              <span key={line.key} data-tone={line.tone}>
                {line.text}
              </span>
            ))}
          </span>
        ) : null}
        <ContinueHint />
      </span>
    </button>
  );
}
