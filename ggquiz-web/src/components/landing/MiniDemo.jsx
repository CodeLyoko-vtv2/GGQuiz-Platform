import { useState } from "react";
import { Link } from "react-router-dom";
import { Volume2 } from "lucide-react";
import BatMascot from "../ai/BatMascot";
import MangaBubble from "../companion/presence/MangaBubble";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { isSignedIn } from "./session";
import { kindForText } from "../../domain/companionDialogue";
import { speakText, stopSpeaking } from "../../utils/speech";
import { playUiSound } from "../../utils/uiSound";
import { t } from "../../i18n";

// Ba thẻ mẫu: mặt trước tiếng Anh (đọc to được), mặt sau là nghĩa theo ngôn ngữ giao diện
const CARDS = [
  { term: "Courage", ipa: "/ˈkʌr.ɪdʒ/", get meaning() { return t("Lòng dũng cảm"); }, example: "She showed great courage." },
  { term: "Journey", ipa: "/ˈdʒɝː.ni/", get meaning() { return t("Hành trình"); }, example: "Every journey begins with one step." },
  { term: "Treasure", ipa: "/ˈtreʒ.ɚ/", get meaning() { return t("Kho báu"); }, example: "Knowledge is a treasure." },
];

// Câu trả lời soạn sẵn để khách thử mà không cần đăng nhập (không gọi AI)
const PROMPTS = [
  {
    id: "explain",
    get ask() { return t("Giải thích từ \"courage\" giúp mình"); },
    get reply() { return t("Courage là lòng dũng cảm: dám làm điều đúng dù đang sợ. Ví dụ: She showed great courage."); },
  },
  {
    id: "quiz",
    get ask() { return t("Ra cho mình 1 câu đố nhanh!"); },
    get reply() { return t("Câu đố đây! \"Treasure\" nghĩa là gì? A. Hành trình  B. Kho báu  C. Lòng dũng cảm. TRẢ LỜI ĐI NÀO!!"); },
  },
  {
    id: "secret",
    get ask() { return t("Bí quyết nhớ từ lâu?"); },
    get reply() { return t("Psst... ôn lại đúng lúc sắp quên, và tự nói to từ đó trong một câu của riêng bạn."); },
  },
  {
    id: "sleep",
    get ask() { return t("Siêu thú đi ngủ"); },
    get reply() { return t("Zzz... mình mơ thấy một kho báu đầy thẻ bài phát sáng..."); },
    kind: "dream",
  },
];

function DemoCard({ card }) {
  const [flipped, setFlipped] = useState(false);
  const speak = (event) => {
    event.stopPropagation();
    stopSpeaking();
    speakText(card.term, { lang: "en" }).catch(() => {});
  };
  return (
    <div className="gg-demo-card" data-flipped={flipped || undefined}>
      <button
        type="button"
        className="gg-demo-card__inner"
        onClick={() => {
          setFlipped((value) => !value);
          playUiSound(flipped ? "fold" : "fan");
        }}
        aria-pressed={flipped}
        aria-label={flipped ? t("{term}: {meaning}. Bấm để lật lại", { term: card.term, meaning: card.meaning }) : t("{term}. Bấm để lật thẻ", { term: card.term })}
      >
        <span className="gg-demo-card__face gg-demo-card__front">
          <span className="gg-demo-card__tag">{t("Thuật ngữ")}</span>
          <span className="gg-demo-card__term">{card.term}</span>
          <span className="gg-demo-card__ipa">{card.ipa}</span>
          <span className="gg-demo-card__hint">{t("Bấm để lật")}</span>
        </span>
        <span className="gg-demo-card__face gg-demo-card__back">
          <span className="gg-demo-card__tag">{t("Định nghĩa")}</span>
          <span className="gg-demo-card__term">{card.meaning}</span>
          <span className="gg-demo-card__ipa">{card.example}</span>
        </span>
      </button>
      <button type="button" className="gg-demo-card__speak gg-tool" onClick={speak} aria-label={t("Nghe phát âm {term}", { term: card.term })}>
        <Volume2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function CompanionDemo() {
  const [active, setActive] = useState(null);
  const current = PROMPTS.find((prompt) => prompt.id === active);
  const line = current ? current.reply : t("Chào bạn! Mình là Huyết Dơi Hầu Cận. Chọn một câu bên dưới để trò chuyện thử nhé.");
  const kind = current?.kind || kindForText(line);
  const sleeping = current?.kind === "dream";

  return (
    <div className="gg-demo-companion">
      <div className="gg-demo-companion__stage" aria-live="polite">
        <MangaBubble key={`${active}-${kind}`} kind={kind} seed={line.length} className="gg-demo-companion__bubble">
          {line}
        </MangaBubble>
        <BatMascot state="idle" className={`gg-demo-companion__bat ${sleeping ? "is-sleeping" : ""}`} />
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {PROMPTS.map((prompt) => (
          <button
            key={prompt.id}
            type="button"
            onClick={() => setActive(prompt.id)}
            aria-pressed={active === prompt.id}
            className="gg-tool px-3 py-2 text-sm font-semibold"
          >
            {prompt.ask}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-gg-muted">
        {t("Bản thử dùng câu trả lời soạn sẵn. Sau khi đăng nhập, Siêu thú trả lời bằng AI thật.")}
      </p>
    </div>
  );
}

/** Trải nghiệm tại chỗ, không cần đăng nhập: lật 3 thẻ bài mẫu (có phát âm) và trò chuyện thử với Siêu thú. */
function MiniDemo() {
  const signedIn = isSignedIn();
  return (
    <section id="demo" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent-text uppercase">{t("Trải nghiệm thử")}</p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-gg-text uppercase sm:text-4xl">
            {t("Chơi thử ngay, chưa cần tài khoản")}
          </h2>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Reveal>
            <div className="gg-corners h-full border border-gg-accent/20 bg-gg-panel p-5 sm:p-6">
              <h3 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Lật thẻ bài ma thuật")}</h3>
              <p className="mt-1 text-sm text-gg-muted">{t("Bấm thẻ để lật, bấm loa để nghe phát âm.")}</p>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CARDS.map((card) => (
                  <DemoCard key={card.term} card={card} />
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div id="companion" className="gg-corners h-full scroll-mt-24 border border-gg-accent/20 bg-gg-panel p-5 sm:p-6">
              <h3 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Trò chuyện cùng Siêu thú hộ mệnh")}</h3>
              <p className="mt-1 text-sm text-gg-muted">{t("Bong bóng đổi hình theo cảm xúc: thì thầm, la hét, suy ngẫm hay mơ màng khi ngủ.")}</p>
              <CompanionDemo />
            </div>
          </Reveal>
        </div>

        {signedIn ? null : (
          <div className="mt-8 text-center">
            <Link to="/register" className="gg-btn-primary px-7 py-3 text-base">
              {t("Tạo tài khoản để lưu tiến độ")}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default MiniDemo;
