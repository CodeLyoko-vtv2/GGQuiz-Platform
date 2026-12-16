import { useState } from "react";
import { guideSections } from "./guideContent";
import { t } from "../../i18n";

/**
 * Sổ hướng dẫn: mục lục bên trái (hàng chip cuộn ngang trên màn hẹp), nội dung mục đang chọn bên phải.
 * Dùng trong GuideModal và trang /help. `initial`: id mục mở sẵn.
 */
function GuideBook({ initial = "start" }) {
  const sections = guideSections();
  const [active, setActive] = useState(sections.some((section) => section.id === initial) ? initial : sections[0].id);
  const current = sections.find((section) => section.id === active) || sections[0];

  return (
    <div className="grid gap-4 md:grid-cols-[13.5rem_minmax(0,1fr)]">
      <nav aria-label={t("Mục lục hướng dẫn")} className="flex gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => setActive(section.id)}
            aria-current={section.id === active ? "true" : undefined}
            className={`gg-seg shrink-0 px-3 py-2 text-left text-sm font-semibold md:w-full ${
              section.id === active ? "text-gg-text" : "text-gg-muted hover:text-gg-text"
            }`}
            data-active={section.id === active || undefined}
          >
            {section.title}
          </button>
        ))}
      </nav>

      <article aria-live="polite" className="min-w-0">
        <h3 className="font-display text-2xl font-bold tracking-wide text-gg-text">{current.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-gg-muted">{current.intro}</p>
        <div className="mt-4 space-y-3">
          {current.items.map((entry) => (
            <section key={entry.title} className="gg-card px-4 py-3">
              <h4 className="text-sm font-bold text-gg-text">{entry.title}</h4>
              <p className="mt-1 text-sm leading-relaxed text-gg-muted">{entry.text}</p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}

export default GuideBook;
