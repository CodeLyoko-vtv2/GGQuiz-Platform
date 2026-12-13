import { useEffect, useState } from "react";
import UiStylePicker from "./UiStylePicker";
import { ImagePlus, Moon, Sun, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import { DEFAULT_AVATARS, resizeImageFile } from "../../utils/appearance";
import { DISPLAY_NAME_MAX, displayNameOf } from "../../domain/username";
import useUsernameAvailability from "../../hooks/useUsernameAvailability";
import { listLocales } from "../../i18n/locales";
import AvatarMark from "./AvatarMark";
import UsernameField from "./UsernameField";
import { t } from "../../i18n";

const TABS = [
  { id: "profile", get label() { return t("Hồ sơ"); } },
  { id: "look", get label() { return t("Giao diện"); } },
  { id: "security", get label() { return t("Bảo mật"); } },
];

function SettingsModal() {
  const settings = useUserSettings();
  const { modal, closeModal, user, persist, theme, setTheme, language, setLanguage, logout } = settings;
  const [tab, setTab] = useState("profile");
  const [displayName, setDisplayName] = useState(displayNameOf(user, ""));
  const [username, setUsername] = useState(user?.username || "");
  const [birthday, setBirthday] = useState(user?.birthday ? String(user.birthday).slice(0, 10) : "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [confirmDelete, setConfirmDelete] = useState("");
  const [busy, setBusy] = useState("");

  const availability = useUsernameAvailability(modal === "settings" ? username : "", {
    currentUsername: user?.username,
  });
  const saved = {
    displayName: displayNameOf(user, ""),
    username: user?.username || "",
    birthday: user?.birthday ? String(user.birthday).slice(0, 10) : "",
    avatar: user?.avatar || "",
  };

  // Hồ sơ được tải lại định kỳ: chỉ đổ lại ô nhập khi giá trị thật sự đổi, kẻo mất chữ đang gõ
  useEffect(() => {
    if (modal !== "settings") return;
    setDisplayName(saved.displayName);
    setUsername(saved.username);
    setBirthday(saved.birthday);
    setAvatar(saved.avatar);
  }, [modal, saved.displayName, saved.username, saved.birthday, saved.avatar]);

  if (modal !== "settings") return null;

  const saveProfile = async () => {
    if (!username) return toast.error(t("Vui lòng nhập tên người dùng."));
    if (availability.status === "invalid" || availability.status === "taken") {
      return toast.error(availability.message);
    }
    setBusy("profile");
    try {
      await persist({ displayName, username, birthday: birthday || null, avatar });
      toast.success(t("Đã lưu hồ sơ"));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      toast.error(t("Xác nhận mật khẩu không khớp"));
      return;
    }
    setBusy("pw");
    try {
      await api.put("/users/me/password", pw);
      toast.success(t("Đã đổi mật khẩu"));
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const removeAccount = async () => {
    setBusy("del");
    try {
      await api.delete("/users/me", { data: { confirm: confirmDelete } });
      toast.success(t("Tài khoản đã xóa"));
      logout();
      window.location.assign("/login");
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
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t("Cài đặt tài khoản")}</h2>
          <button type="button" onClick={closeModal} className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-gg-accent/15">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex gap-2 border-b border-slate-100 px-5 py-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-bold ${
                tab === item.id ? "bg-indigo-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-gg-accent/15"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tab === "profile" ? (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <AvatarMark user={{ ...user, displayName, avatar }} size="xl" />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">
                  <ImagePlus className="h-4 w-4" />
                  {t("Tải ảnh từ máy")}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setAvatar(await resizeImageFile(file));
                      } catch (err) {
                        toast.error(err.message);
                      }
                    }}
                  />
                </label>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold tracking-wide text-slate-400 uppercase">{t("Avatar mặc định · Esports")}</p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {DEFAULT_AVATARS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={`${item.name} · ${item.game}`}
                      onClick={() => setAvatar(item.src)}
                      className={`rounded-2xl p-1 ring-2 ${
                        avatar === item.src ? "ring-indigo-500" : "ring-transparent hover:ring-slate-200"
                      }`}
                    >
                      <img src={item.src} alt={item.name} className="h-14 w-14 rounded-xl bg-slate-100 object-cover" />
                      <span className="mt-1 block text-center text-[10px] font-bold text-slate-500">{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="settings-display-name" className="block text-sm font-semibold">
                  {t("Tên hiển thị")}
                </label>
                <input
                  id="settings-display-name"
                  value={displayName}
                  maxLength={DISPLAY_NAME_MAX}
                  autoComplete="name"
                  onChange={(e) => setDisplayName(e.target.value)}
                  aria-describedby="settings-display-name-hint"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-medium outline-none dark:bg-gg-input"
                />
                <p id="settings-display-name-hint" className="mt-1 text-xs text-gg-muted">
                  {t("Tên hiển thị trên trang cá nhân, bộ thẻ và bí kíp. Có thể trùng với người khác.")}
                </p>
              </div>
              <UsernameField
                id="settings-username"
                value={username}
                onChange={setUsername}
                availability={availability}
                labelClassName="block text-sm font-semibold"
              />
              <label className="block text-sm font-semibold">
                {t("Ngày sinh")}
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none dark:bg-gg-input"
                />
              </label>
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

          {tab === "look" ? (
            <div className="space-y-6">
              <UiStylePicker theme={theme} />
              <div>
                <p className="text-sm font-bold">{t("Chế độ sáng / tối")}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ${
                      theme === "light" ? "bg-indigo-600 text-white" : "border border-slate-200"
                    }`}
                  >
                    <Sun className="h-4 w-4" />{" "}{t("Sáng")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ${
                      theme === "dark" ? "bg-indigo-600 text-white" : "border border-slate-200"
                    }`}
                  >
                    <Moon className="h-4 w-4" />{" "}{t("Tối")}
                  </button>
                </div>
              </div>
              <label className="block text-sm font-bold">
                {t("Ngôn ngữ hệ thống")}
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 dark:bg-gg-input"
                >
                  {listLocales(language).map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {tab === "security" ? (
            <div className="space-y-8">
              <form onSubmit={changePassword} className="space-y-3">
                <p className="text-sm font-bold">{t("Đổi mật khẩu")}</p>
                <input
                  type="password"
                  placeholder={t("Mật khẩu hiện tại")}
                  value={pw.currentPassword}
                  onChange={(e) => setPw((s) => ({ ...s, currentPassword: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:bg-gg-input"
                />
                <input
                  type="password"
                  placeholder={t("Mật khẩu mới")}
                  value={pw.newPassword}
                  onChange={(e) => setPw((s) => ({ ...s, newPassword: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:bg-gg-input"
                />
                <input
                  type="password"
                  placeholder={t("Nhập lại mật khẩu mới")}
                  value={pw.confirm}
                  onChange={(e) => setPw((s) => ({ ...s, confirm: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:bg-gg-input"
                />
                <button
                  type="submit"
                  disabled={busy === "pw"}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white"
                >
                  {busy === "pw" ? t("Đang đổi...") : t("Cập nhật mật khẩu")}
                </button>
              </form>
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                <p className="inline-flex items-center gap-2 text-sm font-extrabold text-red-700 dark:text-red-300">
                  <Trash2 className="h-4 w-4" />
                  {t("Vùng nguy hiểm")}
                </p>
                <p className="mt-1 text-xs text-red-600/80">{t("Xóa tài khoản sẽ xóa bộ thẻ và bí kíp. Không hoàn tác được.")}</p>
                <input
                  value={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.value)}
                  placeholder={t("Gõ \"XÓA\" để xác nhận")}
                  className="mt-3 w-full rounded-xl border border-red-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={busy === "del"}
                  onClick={removeAccount}
                  className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
                >
                  {t("Xóa tài khoản")}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default SettingsModal;
