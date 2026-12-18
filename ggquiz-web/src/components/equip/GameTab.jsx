import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { listDecks } from "../../api/listApi";
import { Decks, Plus } from "../icons";
import { GAMES } from "../games/gameCatalog";
import { MaterialList, MaterialRow, PanelFrame } from "./MaterialList";
import useMaterials from "./useMaterials";
import { t } from "../../i18n";

const loadDecks = () => listDecks("all");

/** Hai bước: chọn một bộ thẻ, rồi chọn đúng trò chơi muốn luyện với bộ đó. */
function GameTab({ items, findEquipped, onToggle, busy }) {
  const [deck, setDeck] = useState(null);
  const [query, setQuery] = useState("");
  const { materials, loading } = useMaterials(loadDecks);

  if (!deck) {
    const needle = query.trim().toLocaleLowerCase("vi");
    const decks = materials.filter((set) => set.title.toLocaleLowerCase("vi").includes(needle));
    return (
      <PanelFrame>
        <p className="mb-2 text-sm font-bold text-gg-text">{t("Bước 1: chọn bộ thẻ")}</p>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("Tìm bộ thẻ")}
          aria-label={t("Tìm bộ thẻ")}
          className="mb-3 w-full border border-gg-border bg-gg-input px-3 py-2 text-sm text-gg-text outline-none focus:border-gg-accent"
        />
        <MaterialList loading={loading} empty={!decks.length}>
          {decks.map((set) => {
            const games = items.filter((item) => item.itemType === "SET_GAME" && item.refId === set.id).length;
            return (
            <MaterialRow
              key={set.id}
              icon={Decks}
              title={set.title}
              subtitle={t("{value} thuật ngữ", { value: set.cardCount || 0 })}
              equipped={games > 0}
              badge={games ? t("Đã trang bị {count}", { count: games }) : undefined}
            >
              <button type="button" className="gg-btn px-3 py-1.5 text-xs" onClick={() => setDeck(set)}>
                {t("Chọn")}
              </button>
            </MaterialRow>
            );
          })}
        </MaterialList>
      </PanelFrame>
    );
  }

  return (
    <PanelFrame>
      <button
        type="button"
        onClick={() => setDeck(null)}
        className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-gg-muted hover:text-gg-text"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("Chọn bộ thẻ khác")}
      </button>
      <p className="mb-3 text-sm font-bold [overflow-wrap:anywhere] text-gg-text">
        {t("Bước 2: chọn trò chơi cho “{title}”", { title: deck.title })}
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {GAMES.map((game) => {
          const stage = { itemType: "SET_GAME", refId: deck.id, gameId: game.id };
          const equipped = findEquipped(stage);
          const Icon = game.icon;
          return (
            <li key={game.id}>
              <button
                type="button"
                aria-pressed={Boolean(equipped)}
                disabled={busy}
                onClick={() => onToggle(stage, equipped)}
                className="gg-tool w-full justify-start! gap-3 px-3 py-2.5 text-left"
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{game.name}</span>
                  <span className="block truncate text-xs text-gg-muted">{game.skill}</span>
                </span>
                {equipped ? <Check className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
              </button>
            </li>
          );
        })}
      </ul>
    </PanelFrame>
  );
}

export default GameTab;
