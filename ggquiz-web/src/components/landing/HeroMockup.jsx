import { Link } from "react-router-dom";
import { BookOpen, Bot, Decks, ScrollText } from "../icons";
import GGQuizLogo from "../brand/GGQuizLogo";
import { FEATURES } from "../../domain/features";
import { isSignedIn } from "./session";
import { t } from "../../i18n";

// Ba "thẻ đặc vụ" của sảnh chờ; thẻ giữa đang được chọn
const PICKS = [
  { code: "01", icon: ScrollText, get name() { return t("Bí kíp"); }, get note() { return t("Trắc nghiệm"); } },
  { code: "02", icon: Decks, active: true, get name() { return t("Bộ thẻ"); }, get note() { return t("Thẻ bài 3D"); } },
  { code: "03", icon: BookOpen, get name() { return t("Sách"); }, get note() { return "PDF"; } },
];

function PickCard({ pick }) {
  const Icon = pick.icon;
  return (
    <div className={`gg-pick ${pick.active ? "gg-pick--active" : ""}`}>
      <span className="gg-pick__code">// {pick.code}</span>
      <span className="gg-pick__mark" aria-hidden="true">{pick.code}</span>
      <Icon className="gg-pick__icon" />
      <span className="gg-pick__ready">READY</span>
      <span className="gg-pick__name">{pick.name}</span>
      <span className="gg-pick__note">{pick.note}</span>
    </div>
  );
}

/** Minh họa đầu trang: sảnh chọn ba loại tài liệu như màn chọn đặc vụ. */
function HeroMockup() {
  return (
    <div className="gg-lobby gg-corners mx-auto w-full max-w-[540px] p-4 sm:p-5">
      <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-gg-muted">
        <span className="flex items-center gap-2">
          <GGQuizLogo className="h-6 w-6" />
          GGQUIZ
        </span>
        <span className="text-gg-accent-2">00:43</span>
      </div>

      <div className="mt-4 grid grid-cols-3 items-end gap-2.5 sm:gap-3">
        {PICKS.map((pick) => (
          <PickCard key={pick.code} pick={pick} />
        ))}
      </div>

      <Link to={isSignedIn() ? "/" : "/register"} className="gg-lobby__start mt-4">
        {isSignedIn() ? t("Vào khu vực học tập") : t("Bắt đầu học")}
      </Link>

      <div className="mt-4 flex items-start gap-3 border-l-2 border-gg-accent-2 bg-gg-bg px-3 py-2.5">
        <Bot className="mt-0.5 h-5 w-5 shrink-0 text-gg-accent-2" />
        <div className="min-w-0">
          <p className="font-display text-sm font-bold tracking-wide text-gg-text uppercase">{FEATURES.assistant.label}</p>
          <p className="text-xs leading-relaxed text-gg-muted">
            {t("“Mình đã soạn xong 20 câu trắc nghiệm Unit 3 kèm lời giải. Bạn xem trước nhé!”")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default HeroMockup;
