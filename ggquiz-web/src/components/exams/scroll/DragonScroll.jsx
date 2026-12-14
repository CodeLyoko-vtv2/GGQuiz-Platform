import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookOpen, CircleHelp, ClipboardCheck, Clock, Download, User } from "../../icons";
import StatBadge from "../../common/StatBadge";
import { AuthorName } from "../../profile/UserIdentityBadge";
import useInView from "../../../hooks/useInView";
import { isPlainClick, zoomProps } from "../../../hooks/useZoomOpen";
import { playHoverSound } from "../../../utils/uiSound";
import { gradeLabel } from "../../../domain/dataLabels";
import { dragonOf } from "./dragons";
import { t } from "../../../i18n";

function Roller({ end }) {
  return (
    <span className="gg-roller" data-end={end} aria-hidden="true">
      <span className="gg-roller__knob" />
      <span className="gg-roller__roll" />
      <span className="gg-roller__knob" />
    </span>
  );
}

/**
 * Một bí kíp dưới dạng cuộn giấy có rồng hộ vệ đứng sau. Cuộn khép chỉ có tên; rê chuột thì hai trục tách ra
 * và lộ thông tin. `resultsOnly`: bí kíp đã thi nhưng không còn được xem, bấm vào chỉ mở kết quả.
 */
function DragonScroll({ exam, index, resultsOnly, opening, onOpen, renderMenu, tourId, tag }) {
  const [pinned, setPinned] = useState(false);
  const [ref, seen] = useInView();
  const dragon = dragonOf(exam.id);
  const path = resultsOnly ? `/exams/${exam.id}/results` : `/exams/${exam.id}`;
  // Rồng bay tiếp theo đúng hướng cuộn giấy đang lao tới
  const chosen = opening?.id === exam.id;
  const zoom = zoomProps(opening, exam.id);
  if (chosen) {
    zoom.style["--fx"] = `${opening.x * 0.18}px`;
    zoom.style["--fy"] = `${opening.y * 0.18 - 36}px`;
  }

  return (
    <li
      ref={ref}
      className="gg-quest gg-zoom"
      data-tour={tourId}
      data-pinned={pinned || undefined}
      data-arrived={seen || undefined}
      {...zoom}
      onPointerEnter={(event) => event.pointerType === "mouse" && !opening && playHoverSound("unroll")}
    >
      {tag}
      {/* Bay vào từ hai phía xen kẽ; lần lượt từng con trong một hàng */}
      <span
        className="gg-dragon"
        data-from={index % 2 ? "right" : "left"}
        style={{ "--glow": dragon.glow, "--delay": `${(index % 6) * 110}ms` }}
        aria-hidden="true"
      >
        <span className="gg-dragon__wings">
          {seen ? <img src={dragon.src} alt="" draggable="false" style={{ objectPosition: dragon.focus }} /> : null}
        </span>
      </span>

      <div className="gg-qscroll">
        <Roller end="top" />
        <div className="gg-qscroll__paper">
          <Link
            to={path}
            aria-label={exam.title}
            className="gg-qscroll__hit"
            onClick={(event) => {
              if (!isPlainClick(event)) return;
              event.preventDefault();
              onOpen(exam, event.currentTarget.closest("li"), path);
            }}
          />
          <h2 className="gg-qscroll__title line-clamp-2 text-lg leading-snug font-bold [overflow-wrap:anywhere]">
            {exam.title}
          </h2>

          <div className="gg-qscroll__more">
            <div className="gg-qscroll__inner">
              {exam.description ? (
                <p className="line-clamp-3 text-sm text-gg-muted">{exam.description}</p>
              ) : (
                <p className="text-sm text-gg-muted italic">{t("Chưa có mô tả")}</p>
              )}
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5 text-gg-accent-text" />
                  {gradeLabel(exam.grade)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-gg-accent-text" />
                  {t("{durationMinutes} phút", { durationMinutes: exam.durationMinutes })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CircleHelp className="h-3.5 w-3.5 text-gg-accent-text" />
                  {exam.questionCount || 0}{" "}{t("câu")}
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-gg-muted">
                <StatBadge icon={ClipboardCheck} value={exam.myPracticeCount} label={t("lượt thi thử của bạn")} />
                <StatBadge icon={Download} value={exam.downloadCount} label={t("lượt tải")} />
                <StatBadge icon={Bookmark} value={exam.saveCount} label={t("lượt lưu")} active={exam.isSaved} />
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <p className="inline-flex min-w-0 items-center gap-1.5 text-xs text-gg-muted">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <AuthorName user={exam.user} className="truncate" />
                </p>
                <span className="shrink-0 text-xs font-bold text-gg-accent-text">
                  {resultsOnly ? t("Xem kết quả") : t("Xem chi tiết")} ➔
                </span>
              </div>
            </div>
          </div>

          {renderMenu ? <div className="gg-qscroll__menu">{renderMenu(setPinned)}</div> : null}
        </div>
        <Roller end="bottom" />
      </div>
    </li>
  );
}

export default DragonScroll;
