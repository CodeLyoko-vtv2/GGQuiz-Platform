import { BookOpenCheck } from "lucide-react";
import { Backpack, Decks, ScrollText } from "../icons";
import { FEATURES } from "../../domain/features";
import { intlLocale, t } from "../../i18n";

/** Một ô số; ô lượt lưu có thêm thanh tiến tới mốc thưởng kế tiếp. */
function Stat({ label, value, next }) {
  const number = (amount) => amount.toLocaleString(intlLocale());
  return (
    <div className="gg-stat">
      <dt>{label}</dt>
      <dd>{number(value)}</dd>
      {next ? (
        <div className="mt-1">
          <div
            className="gg-stat__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={next.threshold}
            aria-valuenow={Math.min(value, next.threshold)}
          >
            <span style={{ width: `${Math.min(100, (value / next.threshold) * 100)}%` }} />
          </div>
          <p className="mt-1 text-[11px] font-medium text-gg-muted">
            {t("Mốc {threshold} lượt: +{xp} XP", { threshold: number(next.threshold), xp: number(next.xp) })}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function Group({ icon: Icon, title, children }) {
  return (
    <section className="gg-card p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-gg-text uppercase">
        <Icon className="h-5 w-5 text-gg-accent" />
        {title}
      </h3>
      <dl className="mt-3 space-y-3">{children}</dl>
    </section>
  );
}

/** Mười chỉ số học tập của một hồ sơ. */
function ProfileStats({ stats }) {
  const { studyset, exam, folder, book } = stats;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Group icon={Decks} title={t("Bộ thẻ")}>
        <Stat label={t("Đã tạo")} value={studyset.created} />
        <Stat label={t("Lượt người khác lưu")} value={studyset.saves.total} next={studyset.saves.next} />
        <Stat label={t("Học hết 100%")} value={studyset.completed} />
      </Group>
      <Group icon={ScrollText} title={t("Bí kíp")}>
        <Stat label={t("Đã tạo")} value={exam.created} />
        <Stat label={t("Lượt người khác lưu")} value={exam.saves.total} next={exam.saves.next} />
        <Stat label={t("Đã luyện thi")} value={exam.practiced} />
      </Group>
      <Group icon={Backpack} title={FEATURES.inventory.label}>
        <Stat label={t("Đã tạo")} value={folder.created} />
        <Stat label={t("Lượt người khác lưu")} value={folder.saves.total} next={folder.saves.next} />
        <Stat label={t("Hoàn thành 100%")} value={folder.completed} />
      </Group>
      <Group icon={BookOpenCheck} title={t("Sách điện tử")}>
        <Stat label={t("Đã đọc hết")} value={book.completed} />
      </Group>
    </div>
  );
}

export default ProfileStats;
