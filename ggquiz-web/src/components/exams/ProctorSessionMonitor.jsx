import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { getStoredUser } from "../../api/client";
import { getActiveRoom } from "../../api/liveExamApi";
import { isRoomPath, shouldRemind } from "../../domain/proctorAway";
import { clearAway, markAway, markPrompted, readAway, subscribeAway } from "../../utils/proctorAway";
import ConfirmDialog from "../common/ConfirmDialog";
import { t } from "../../i18n";

// Kiểm tra thường xuyên để nhắc đúng mốc 5 phút; chỉ gọi máy chủ khi đã tới lúc nhắc
const CHECK_MS = 15_000;

let snapshot = readAway();
const subscribe = (listener) =>
  subscribeAway(() => {
    snapshot = readAway();
    listener();
  });
const getSnapshot = () => snapshot;

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds || 0));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * Bộ theo dõi giám thị toàn cục (gắn ở App, nên chạy trên mọi trang kể cả trang toàn màn hình): giám thị đã rời
 * trang quản lý một phòng thi đang tính giờ thì cứ 5 phút bật hộp thoại nhắc quay lại, cho tới khi quay lại
 * phòng hoặc kỳ thi kết thúc. Lúc mở ứng dụng cũng hỏi máy chủ xem có phòng nào mình đang coi thi dở không.
 */
function ProctorSessionMonitor() {
  const away = useSyncExternalStore(subscribe, getSnapshot);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(null);
  const checking = useRef(false);
  const userId = getStoredUser()?.id ?? null;

  // Mở ứng dụng (hoặc đổi tài khoản): phòng đang thi mà giám thị không ở trang quản lý thì nhắc ngay
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    getActiveRoom()
      .then((active) => {
        if (cancelled || !active || active.role !== "host" || active.status !== "live") return;
        if (isRoomPath(window.location.pathname, active.sessionId)) return;
        markAway({ sessionId: active.sessionId, userId, examTitle: active.examTitle, code: active.code }, { remindNow: true });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const mine = away && (!away.userId || !userId || String(away.userId) === String(userId)) ? away : null;
  const onRoomPage = Boolean(mine) && isRoomPath(pathname, mine.sessionId);

  // Quay lại đúng trang quản lý phòng thì thôi theo dõi. Chỉ xét khi đường dẫn đổi: lúc bấm "Vẫn rời đi",
  // bản ghi được ghi trước khi điều hướng xong, nên còn một lần vẽ ở trang phòng mà không được xóa nó đi
  useEffect(() => {
    const record = readAway();
    if (record && isRoomPath(pathname, record.sessionId)) clearAway(record.sessionId);
  }, [pathname]);

  const check = useCallback(async () => {
    const record = readAway();
    if (!record || checking.current || !getStoredUser()) return;
    if (isRoomPath(window.location.pathname, record.sessionId)) return;
    if (!shouldRemind({ now: Date.now(), lastPromptAt: record.lastPromptAt })) return;
    checking.current = true;
    try {
      const { data } = await api.get(`/live-exams/${record.sessionId}`, { skipAuthHandler: true });
      const session = data.session;
      if (!session?.isHost || session.status !== "live") {
        clearAway(record.sessionId);
        return;
      }
      markPrompted();
      setPrompt({
        sessionId: session.id,
        code: session.code,
        title: session.exam?.title || record.examTitle,
        remaining: session.remainingSeconds,
      });
    } catch (err) {
      // Phòng đã bị xóa / không còn quyền: thôi theo dõi. Lỗi mạng thì thử lại ở lần kiểm tra sau.
      if ([403, 404].includes(err?.response?.status)) clearAway(record.sessionId);
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    if (!mine || onRoomPage) return undefined;
    const first = window.setTimeout(check, 0);
    const timer = window.setInterval(check, CHECK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [mine, onRoomPage, check]);

  const open = Boolean(prompt) && Boolean(mine) && !onRoomPage;

  return (
    <ConfirmDialog
      open={open}
      tone="danger"
      title={t("Phòng thi của bạn vẫn đang diễn ra")}
      message={t(
        "Phòng thi {code} ({title}) vẫn đang tính giờ, còn {time}. Giám thị không nên rời vị trí coi thi khi thí sinh đang làm bài: hãy quay lại để theo dõi cảnh báo gian lận và trạng thái nộp bài.",
        { code: prompt?.code || "", title: prompt?.title || "", time: formatClock(prompt?.remaining) }
      )}
      cancelLabel={t("Nhắc lại sau 5 phút")}
      confirmLabel={t("Quay lại phòng thi ngay")}
      onCancel={() => setPrompt(null)}
      onConfirm={() => {
        const target = prompt.sessionId;
        setPrompt(null);
        navigate(`/live/${target}`);
      }}
    />
  );
}

export default ProctorSessionMonitor;
