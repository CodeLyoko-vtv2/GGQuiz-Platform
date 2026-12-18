// Thẻ "Giao diện" của Cài đặt, theo thứ tự: Phong cách → Chế độ → Âm thanh → Ngôn ngữ.
// Mỗi phần đọc / ghi cùng nguồn với nút trên thanh đầu trang nên hai nơi luôn khớp nhau.
import { Globe2, Palette, SunMoon, Volume2 } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import { listLocales } from "../../i18n/locales";
import { t } from "../../i18n";
import SelectDropdown from "../SelectDropdown";
import ThemeToggle from "../common/ThemeToggle";
import SoundControls from "../layout/SoundControls";
import UiStylePicker from "./UiStylePicker";

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section className="gg-settings-section">
      <h3 className="flex items-center gap-2 text-sm font-bold text-gg-text">
        <Icon className="h-4 w-4 text-(--gg-accent-text)" aria-hidden="true" />
        {title}
      </h3>
      {hint ? <p className="mt-0.5 text-xs text-gg-muted">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function AppearanceSettings() {
  const { theme, language, setLanguage } = useUserSettings();
  return (
    <div className="space-y-6">
      <Section icon={Palette} title={t("Phong cách")}>
        <UiStylePicker theme={theme} />
      </Section>
      <Section icon={SunMoon} title={t("Chế độ")} hint={t("Sáng hoặc tối, đổi ngay trên mọi trang.")}>
        <ThemeToggle size="lg" />
      </Section>
      <Section icon={Volume2} title={t("Âm thanh")} hint={t("Hiệu ứng và nhạc nền chỉnh riêng, giống nút loa trên thanh đầu trang.")}>
        <SoundControls />
      </Section>
      <Section icon={Globe2} title={t("Ngôn ngữ")}>
        <SelectDropdown
          options={listLocales(language).map((item) => ({ id: item.code, label: item.name }))}
          value={language}
          onChange={setLanguage}
          ariaLabel={t("Ngôn ngữ hệ thống")}
          className="w-full max-w-sm"
          buttonClassName="gg-field w-full px-3 py-2 text-sm"
        />
      </Section>
    </div>
  );
}

export default AppearanceSettings;
