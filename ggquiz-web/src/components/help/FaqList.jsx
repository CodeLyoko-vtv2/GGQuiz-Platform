import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { faqItems } from "./faqContent";

/** Danh sách hỏi đáp dạng accordion (mở một câu, các câu khác vẫn mở được cùng lúc). */
function FaqList({ initialOpen = "free" }) {
  const [open, setOpen] = useState(() => new Set(initialOpen ? [initialOpen] : []));
  const baseId = useId();
  const toggle = (id) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-3">
      {faqItems().map((entry) => {
        const expanded = open.has(entry.id);
        const panelId = `${baseId}-${entry.id}`;
        return (
          <div key={entry.id} className="gg-card overflow-hidden">
            <h3>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(entry.id)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-base font-bold text-gg-text"
              >
                {entry.question}
                <ChevronDown className={`h-5 w-5 shrink-0 text-gg-accent-text transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
            </h3>
            <div id={panelId} role="region" hidden={!expanded} className="px-5 pb-5 text-sm leading-relaxed text-gg-muted">
              {entry.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default FaqList;
