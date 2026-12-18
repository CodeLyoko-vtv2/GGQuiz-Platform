import { Square, Volume2 } from "lucide-react";
import { t } from "../../i18n";

const lineItem = (item, index, exerciseId) => ({
  url: item.audioUrl,
  text: item.text,
  line: `${exerciseId}:${index}`,
});

/** Hội thoại / bài đọc: nghe từng câu hoặc cả bài, bản dịch hiện dưới mỗi câu. */
function DialogueExercise({ exercise, translate, player }) {
  const allKey = `all:${exercise.id}`;
  const playingAll = player.playingKey === allKey;

  const playAll = () =>
    player.play(
      allKey,
      // Có tệp ghi âm cả bài thì phát tệp đó, không thì đọc lần lượt từng câu
      exercise.audioUrl
        ? [{ url: exercise.audioUrl }]
        : exercise.items.map((item, index) => lineItem(item, index, exercise.id))
    );

  return (
    <div>
      <button type="button" onClick={playAll} className="gg-btn mb-3 px-3 py-1.5 text-sm">
        {playingAll ? <Square className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {playingAll ? t("Dừng") : t("Nghe cả bài")}
      </button>
      <ul className="space-y-1">
        {exercise.items.map((item, index) => {
          const key = `${exercise.id}:${index}`;
          const active = player.playingLine === key || player.playingKey === key;
          return (
            <li key={key} className={`flex gap-3 px-2 py-2 ${active ? "bg-gg-accent/15" : ""}`}>
              <button
                type="button"
                onClick={() => player.play(key, [lineItem(item, index, exercise.id)])}
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border transition ${
                  active
                    ? "border-gg-accent bg-gg-accent text-gg-on-accent"
                    : "border-gg-border text-gg-accent hover:border-gg-accent"
                }`}
                aria-label={active ? t("Dừng đọc câu này") : t("Nghe câu {value}", { value: index + 1 })}
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {item.speaker ? <span className="mr-1.5 font-bold text-gg-accent">{item.speaker}:</span> : null}
                  {item.text}
                </p>
                {translate && item.translation ? (
                  <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-wrap text-gg-muted italic">
                    {item.translation}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default DialogueExercise;
