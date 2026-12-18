// Phong cách (Valorant/Fantasy), sáng/tối và ngôn ngữ. Lưu trên máy (AsyncStorage);
// nếu đã đăng nhập thì báo lên tài khoản (language, theme) như web, lỗi mạng thì bỏ qua vì chỉ là tùy chọn.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import * as Localization from "expo-localization";
import { nextThemeStyle, normalizeThemeStyle, themeStyleOf, themeStylePosition, THEME_STYLES } from "../../../shared/uiStyles.js";
import { paletteOf, type Palette, type StyleId, type ThemeMode } from "../theme/palettes";
import { prefs } from "../storage/session";
import { setLocale, useLocale } from "../i18n";
import { DEFAULT_LOCALE, supportedLocaleOf, type LocaleCode } from "../i18n/locales";
import { updateProfile } from "../api/auth";

export type ModeChoice = ThemeMode | "system";

type Settings = {
  ready: boolean;
  style: StyleId;
  styleName: string;
  stylePosition: string;
  modeChoice: ModeChoice;
  mode: ThemeMode;
  language: LocaleCode;
  /** Ngôn ngữ đã nạp xong từ điển (khác `language` trong khoảnh khắc đang tải). */
  locale: LocaleCode;
  palette: Palette;
  cycleStyle: () => void;
  setStyle: (style: StyleId) => void;
  setModeChoice: (mode: ModeChoice) => void;
  setLanguage: (code: LocaleCode) => void;
  /** Dùng sau khi đăng nhập: nạp lựa chọn đã lưu trên tài khoản nếu máy này chưa chọn. */
  adoptAccount: (account: { theme?: string; language?: string }) => void;
};

const KEYS = { style: "ggquiz_ui_style", mode: "ggquiz_mode", language: "ggquiz_language" };
const Ctx = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  // Đổi ngôn ngữ phải làm mọi màn hình vẽ lại: `locale` nằm trong giá trị context nên mọi nơi dùng useSettings/useTheme đều cập nhật
  const locale = useLocale();
  const [ready, setReady] = useState(false);
  const [style, setStyleState] = useState<StyleId>("valorant");
  const [modeChoice, setModeState] = useState<ModeChoice>("system");
  const [language, setLanguageState] = useState<LocaleCode>(DEFAULT_LOCALE);
  const [explicit, setExplicit] = useState({ mode: false, language: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      const [savedStyle, savedMode, savedLanguage] = await Promise.all([prefs.get(KEYS.style), prefs.get(KEYS.mode), prefs.get(KEYS.language)]);
      const deviceLanguage = supportedLocaleOf(Localization.getLocales()[0]?.languageCode);
      const code = (savedLanguage as LocaleCode | null) ?? deviceLanguage;
      await setLocale(code);
      if (!alive) return;
      setStyleState(normalizeThemeStyle(savedStyle) as StyleId);
      if (savedMode === "light" || savedMode === "dark" || savedMode === "system") setModeState(savedMode);
      setLanguageState(code);
      setExplicit({ mode: Boolean(savedMode), language: Boolean(savedLanguage) });
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const mode: ThemeMode = modeChoice === "system" ? (system === "dark" ? "dark" : "light") : modeChoice;

  const quietSync = (body: { theme?: "light" | "dark"; language?: string }) => {
    updateProfile(body).catch(() => {});
  };

  const cycleStyle = useCallback(() => {
    setStyleState((current) => {
      const next = nextThemeStyle(current) as StyleId;
      prefs.set(KEYS.style, next);
      return next;
    });
  }, []);

  const setStyle = useCallback((next: StyleId) => {
    setStyleState(normalizeThemeStyle(next) as StyleId);
    prefs.set(KEYS.style, next);
  }, []);

  const setModeChoice = useCallback((choice: ModeChoice) => {
    setModeState(choice);
    setExplicit((prev) => ({ ...prev, mode: true }));
    prefs.set(KEYS.mode, choice);
    if (choice !== "system") quietSync({ theme: choice });
  }, []);

  const setLanguage = useCallback((code: LocaleCode) => {
    setLanguageState(code);
    setExplicit((prev) => ({ ...prev, language: true }));
    prefs.set(KEYS.language, code);
    setLocale(code);
    quietSync({ language: code });
  }, []);

  const adoptAccount = useCallback(
    (account: { theme?: string; language?: string }) => {
      if (!explicit.language && account.language && account.language !== language) {
        setLanguageState(account.language as LocaleCode);
        setLocale(account.language);
      }
      if (!explicit.mode && (account.theme === "light" || account.theme === "dark")) setModeState(account.theme);
    },
    [explicit, language],
  );

  const value = useMemo<Settings>(
    () => ({
      ready,
      style,
      styleName: themeStyleOf(style)?.name ?? style,
      stylePosition: `${themeStylePosition(style)}/${THEME_STYLES.length}`,
      modeChoice,
      mode,
      language,
      locale,
      palette: paletteOf(style, mode),
      cycleStyle,
      setStyle,
      setModeChoice,
      setLanguage,
      adoptAccount,
    }),
    [ready, style, modeChoice, mode, language, locale, cycleStyle, setStyle, setModeChoice, setLanguage, adoptAccount],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const value = useContext(Ctx);
  if (!value) throw new Error("useSettings phải nằm trong SettingsProvider");
  return value;
}

export const useTheme = () => useSettings().palette;
