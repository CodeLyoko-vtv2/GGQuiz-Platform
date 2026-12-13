import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import api, { clearAuthSession, getApiErrorMessage, getStoredUser, saveAuthSession } from "../api/client";
import { setLocale, t } from "../i18n";
import { readAppearance, writeAppearance } from "../utils/appearancePrefs";

const UserSettingsContext = createContext(null);

export function UserSettingsProvider({ children }) {
  const stored = getStoredUser();
  const local = readAppearance();
  const [user, setUser] = useState(stored);
  const [theme, setTheme] = useState(local.theme || stored?.theme || "light");
  const [language, setLanguage] = useState(local.language || stored?.language || "vi");
  const [plan, setPlan] = useState(stored?.plan || "free");
  const [upgradePending, setUpgradePending] = useState(Boolean(stored?.upgradePending));
  const [modal, setModal] = useState("");
  // Lựa chọn ngôn ngữ máy chủ chưa lưu được thì không để hồ sơ tải về ghi đè
  const languagePending = useRef(Boolean(local.languagePending));
  const languageEdits = useRef(0);

  const markLanguagePending = (pending) => {
    languagePending.current = pending;
    writeAppearance({ languagePending: pending });
  };

  const applyUser = (next) => {
    if (!next) return;
    setUser(next);
    if (next.theme) setTheme(next.theme);
    if (next.language && !languagePending.current) setLanguage(next.language);
    if (next.plan) setPlan(next.plan);
    if (next.upgradePending != null) setUpgradePending(Boolean(next.upgradePending));
    const token = localStorage.getItem("token");
    saveAuthSession({ token, user: { ...getStoredUser(), ...next } });
  };

  useEffect(() => {
    writeAppearance({ theme, language });
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
  }, [theme, language]);

  useEffect(() => {
    setLocale(language).catch(() => toast.error(t("Không tải được gói ngôn ngữ. Kiểm tra mạng rồi chọn lại.")));
  }, [language]);

  useEffect(() => {
    if (!localStorage.getItem("token")) return undefined;
    let cancelled = false;
    const load = () => {
      // Đã đăng xuất thì thôi hỏi, kẻo bị coi là hết phiên và đẩy sang trang đăng nhập
      if (!localStorage.getItem("token")) return;
      const edits = languageEdits.current;
      api
        .get("/users/me")
        .then(({ data }) => {
          if (cancelled || !data.user) return;
          // Vừa đổi ngôn ngữ trong lúc chờ thì phản hồi này mang giá trị cũ
          applyUser(edits === languageEdits.current ? data.user : { ...data.user, language: undefined });
        })
        .catch(() => {});
    };
    load();
    const timer = window.setInterval(load, upgradePending ? 12000 : 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [upgradePending, user?.id]);

  const persist = async (patch) => {
    const { data } = await api.patch("/users/profile", patch);
    applyUser(data.user);
    return data.user;
  };

  const saveLanguage = async (next) => {
    languageEdits.current += 1;
    const edit = languageEdits.current;
    setLanguage(next);
    if (!localStorage.getItem("token")) return;
    markLanguagePending(true);
    try {
      const saved = await persist({ language: next });
      if (edit !== languageEdits.current) return;
      if (saved?.language === next) markLanguagePending(false);
      else toast.error(t("Máy chủ đang chạy bản cũ nên chưa lưu được ngôn ngữ vào tài khoản. Hãy khởi động lại backend."));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const value = useMemo(
    () => ({
      user,
      theme,
      language,
      plan,
      upgradePending,
      isPremium: plan === "premium",
      modal,
      openModal: (name) => setModal(name),
      closeModal: () => setModal(""),
      setTheme: async (next) => {
        setTheme(next);
        if (localStorage.getItem("token")) persist({ theme: next }).catch(() => {});
      },
      setLanguage: saveLanguage,
      setPlan: async (next) => {
        setPlan(next);
      },
      persist,
      applyUser,
      logout: () => {
        clearAuthSession();
        markLanguagePending(false);
        setUser(null);
        setPlan("free");
        setUpgradePending(false);
        setModal("");
      },
    }),
    [user, theme, language, plan, upgradePending, modal]
  );

  return <UserSettingsContext.Provider value={value}>{children}</UserSettingsContext.Provider>;
}

export function useUserSettings() {
  const ctx = useContext(UserSettingsContext);
  if (!ctx) throw new Error("useUserSettings must be used within UserSettingsProvider");
  return ctx;
}
