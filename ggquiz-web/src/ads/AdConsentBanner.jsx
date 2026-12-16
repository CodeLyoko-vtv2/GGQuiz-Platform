import { Cookie, X } from "lucide-react";
import { closeConsentSettings } from "./adConsent";
import ConsentChoices from "./ConsentChoices";
import useAdConsent, { useAdConsentSync } from "./useAdConsent";
import { t } from "../i18n";

/**
 * Bước đồng ý cookie và quảng cáo ở góc dưới bên trái (góc phải là Siêu thú hộ mệnh). Hiện khi chưa chọn, hoặc
 * khi người dùng bấm "Thay đổi lựa chọn cookie". Từ chối thì quảng cáo vẫn có nhưng không cá nhân hóa; người học
 * không bị chặn lại. Cũng là nơi duy nhất đồng bộ lựa chọn với tài khoản.
 */
function AdConsentBanner() {
  useAdConsentSync();
  const { consent, editing, choose } = useAdConsent();
  if (consent && !editing) return null;
  return (
    <section className="gg-consent gg-menu" role="region" aria-label={t("Cookie và quảng cáo")}>
      <div className="flex items-center gap-2">
        <p className="flex flex-1 items-center gap-2 text-sm font-bold text-gg-text">
          <Cookie className="h-4 w-4 text-(--gg-accent-text)" aria-hidden="true" />
          {t("Cookie và quảng cáo")}
        </p>
        {consent ? (
          <button type="button" onClick={closeConsentSettings} aria-label={t("Đóng")} className="gg-tool p-1">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-gg-muted">
        {t("GGQuiz dùng cookie cần thiết để đăng nhập và ghi nhớ cài đặt. Với sự đồng ý của bạn, quảng cáo ngắn có thể được cá nhân hóa. Thành viên VIP không thấy quảng cáo.")}
      </p>
      {consent ? (
        <p className="mt-1 text-xs text-gg-muted">{t("Bạn có thể đổi lựa chọn này bất cứ lúc nào ở chân trang hoặc Cài đặt → Bảo mật.")}</p>
      ) : null}
      <div className="mt-3">
        <ConsentChoices current={consent} onChoose={choose} />
      </div>
    </section>
  );
}

export default AdConsentBanner;
