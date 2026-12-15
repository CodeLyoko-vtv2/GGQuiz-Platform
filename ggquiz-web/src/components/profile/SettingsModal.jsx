import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import useNow from "../../hooks/useNow";
import { remainingLabel } from "../../utils/countdown";
import { DISPLAY_NAME_MAX, displayNameOf } from "../../domain/username";
import useUsernameAvailability from "../../hooks/useUsernameAvailability";
import AgentPicker from "./AgentPicker";
import AppearanceSettings from "./AppearanceSettings";
import SecuritySettings from "./SecuritySettings";
import AvatarMark from "./AvatarMark";
import DobFields from "./DobFields";
import UsernameField from "./UsernameField";
import { t } from "../../i18n";

const TABS = [
  { id: "profile", get label() { return t("Hồ sơ"); } },
  { id: "look", get label() { return t("Giao diện"); } },
  { id: "security", get label() { return t("Bảo mật"); } },
];

function SettingsModal() {
  const settings = useUserSettings();
  const { modal, closeModal, user, persist } = settings;
  const [tab, setTab] = useState("profile");
  const [displayName, setDisplayName] = useState(displayNameOf(user, ""));
  const [username, setUsername] = useState(user?.username || "");
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || "");
  const [isDobPublic, setDobPublic] = useState(Boolean(user?.isDobPublic));
  const [busy, setBusy] = useState("");

  const availability = useUsernameAvailability(modal === "settings" ? username : "", {
    currentUsername: user?.username,
  });
  const saved = {
    displayName: displayNameOf(user, ""),
    username: user?.username || "",
    dateOfBirth: user?.dateOfBirth || "",
    isDobPublic: Boolean(user?.isDobPublic),
  };

  // Đang trong thời gian chờ đổi tên thì khóa ô và đếm ngược
  const now = useNow(30000, modal === "settings");
  const lockedNote = (until) => {
    const left = until ? Date.parse(until) - now : 0;
    return left > 0 ? t("Đổi được sau {time}", { time: remainingLabel(left) }) : "";
  };
  const nameLock = lockedNote(user?.displayNameLockedUntil);
  const usernameLock = lockedNote(user?.usernameLockedUntil);

  // Hồ sơ được tải lại định kỳ: chỉ đổ lại ô nhập khi giá trị thật sự đổi, kẻo mất chữ đang gõ
  useEffect(() => {
    if (modal !== "settings") return;
    setDisplayName(saved.displayName);
    setUsername(saved.username);
    setDateOfBirth(saved.dateOfBirth);
    setDobPublic(saved.isDobPublic);
  }, [modal, saved.displayName, saved.username, saved.dateOfBirth, saved.isDobPublic]);

  if (modal !== "settings") return null;

  const saveProfile = async () => {
    if (!username) return toast.error(t("Vui lòng nhập tên người dùng."));
    if (availability.status === "invalid" || availability.status === "taken") {
      return toast.error(availability.message);
    }
    setBusy("profile");
    try {
      await persist({ displayName, username, isDobPublic, ...(dateOfBirth ? { dateOfBirth } : {}) });
      toast.success(t("Đã lưu hồ sơ"));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 px-4" onClick={closeModal}>
      <div
        className="gg-dialog flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gg-border px-5 py-4">
          <h2 className="text-lg font-extrabold text-gg-text">{t("Cài đặt tài khoản")}</h2>
          <button type="button" onClick={closeModal} aria-label={t("Đóng")} className="gg-tool p-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-2 border-b border-gg-border px-5 py-2" role="tablist">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className="gg-settings-tab"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tab === "profile" ? (
            <div className="space-y-5">
              <div className="flex items-center gap-4 py-2">
                <AvatarMark user={user} size="xl" />
                <p className="text-sm text-gg-muted">
                  {t("Ảnh đại diện là chân dung agent bạn chọn, khung và viền đổi theo hạng.")}
                </p>
              </div>
              <AgentPicker user={user} onEquip={(selectedAgent) => persist({ selectedAgent })} />
              <div>
                <label htmlFor="settings-display-name" className="block text-sm font-semibold">
                  {t("Tên hiển thị")}
                </label>
                <input
                  id="settings-display-name"
                  value={displayName}
                  maxLength={DISPLAY_NAME_MAX}
                  autoComplete="name"
                  disabled={Boolean(nameLock)}
                  onChange={(e) => setDisplayName(e.target.value)}
                  aria-describedby="settings-display-name-hint"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-medium outline-none dark:bg-gg-input"
                />
                <p id="settings-display-name-hint" className="mt-1 text-xs text-gg-muted">
                  {nameLock ? (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Lock className="h-3 w-3" /> {nameLock}
                    </span>
                  ) : (
                    t("Có thể trùng với người khác. Sau khi đổi phải đợi 7 ngày mới đổi tiếp được.")
                  )}
                </p>
              </div>
              <UsernameField
                id="settings-username"
                value={username}
                onChange={setUsername}
                availability={availability}
                labelClassName="block text-sm font-semibold"
                lockedNote={usernameLock}
              />
              {usernameLock ? null : (
                <p className="-mt-3 text-xs text-gg-muted">{t("Sau khi đổi @username phải đợi 30 ngày mới đổi tiếp được.")}</p>
              )}
              <DobFields
                id="settings-dob"
                value={dateOfBirth}
                onChange={setDateOfBirth}
                isPublic={isDobPublic}
                onPublicChange={setDobPublic}
                inputClassName="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:bg-gg-input"
                labelClassName="block text-sm font-semibold"
              />
              <label className="block text-sm font-semibold">
                Email
                <input
                  value={user?.email || ""}
                  readOnly
                  className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 dark:bg-gg-input"
                />
              </label>
              <button
                type="button"
                disabled={busy === "profile"}
                onClick={saveProfile}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white"
              >
                {busy === "profile" ? t("Đang lưu...") : t("Lưu hồ sơ")}
              </button>
            </div>
          ) : null}

          {tab === "look" ? <AppearanceSettings /> : null}

          {tab === "security" ? <SecuritySettings /> : null}
        </div>
      </div>
    </div>
  );
}

export default SettingsModal;
